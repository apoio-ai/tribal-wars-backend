const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// Dados dos edifícios
const buildingData = {
    headquarters: { baseCost: { wood: 100, clay: 150, iron: 50 }, multiplier: 1.5, buildTime: 5 },
    barracks: { baseCost: { wood: 200, clay: 170, iron: 90 }, multiplier: 1.4, buildTime: 6 },
    lumbermill: { baseCost: { wood: 80, clay: 100, iron: 30 }, multiplier: 1.3, buildTime: 4, production: 30 },
    claypit: { baseCost: { wood: 100, clay: 80, iron: 30 }, multiplier: 1.3, buildTime: 4, production: 30 },
    ironmine: { baseCost: { wood: 100, clay: 80, iron: 50 }, multiplier: 1.3, buildTime: 5, production: 20 },
    warehouse: { baseCost: { wood: 130, clay: 160, iron: 90 }, multiplier: 1.3, buildTime: 4, capacity: 1000 },
    farm: { baseCost: { wood: 100, clay: 80, iron: 40 }, multiplier: 1.3, buildTime: 3, population: 10 },
    market: { baseCost: { wood: 200, clay: 150, iron: 150 }, multiplier: 1.4, buildTime: 5 },
    workshop: { baseCost: { wood: 300, clay: 200, iron: 250 }, multiplier: 1.5, buildTime: 7 },
    wall: { baseCost: { wood: 150, clay: 200, iron: 100 }, multiplier: 1.5, buildTime: 6 }
};

// Calcular custo do edifício
function calculateCost(building, level) {
    const data = buildingData[building];
    if (!data) return null;
    
    return {
        wood: Math.floor(data.baseCost.wood * Math.pow(data.multiplier, level)),
        clay: Math.floor(data.baseCost.clay * Math.pow(data.multiplier, level)),
        iron: Math.floor(data.baseCost.iron * Math.pow(data.multiplier, level))
    };
}

// @route   GET /api/village
// @desc    Obter dados da aldeia
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('village stats conqueredVillages');
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        res.json({ village: user.village, stats: user.stats, conqueredVillages: user.conqueredVillages });
    } catch (error) {
        console.error('Erro ao buscar aldeia:', error);
        res.status(500).json({ error: 'Erro ao buscar dados da aldeia' });
    }
});

// @route   POST /api/village/build
// @desc    Construir ou melhorar edifício
// @access  Private
router.post('/build', auth, async (req, res) => {
    const { building } = req.body;

    if (!buildingData[building]) {
        return res.status(400).json({ error: 'Edifício inválido' });
    }

    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        const currentLevel = user.village.buildings[building] || 0;
        const cost = calculateCost(building, currentLevel);

        // Verificar recursos
        if (user.village.resources.wood < cost.wood ||
            user.village.resources.clay < cost.clay ||
            user.village.resources.iron < cost.iron) {
            return res.status(400).json({ error: 'Recursos insuficientes' });
        }

        // Verificar se já tem construção em andamento
        if (user.village.buildQueue.length > 0) {
            return res.status(400).json({ error: 'Já tem uma construção em andamento' });
        }

        // Subtrair recursos
        user.village.resources.wood -= cost.wood;
        user.village.resources.clay -= cost.clay;
        user.village.resources.iron -= cost.iron;

        // Adicionar à fila de construção
        const buildTime = buildingData[building].buildTime;
        const completesAt = new Date(Date.now() + buildTime * 1000); // segundos

        user.village.buildQueue.push({
            building,
            level: currentLevel + 1,
            completesAt
        });

        // Adicionar EXP
        user.stats.exp += 10;
        if (user.stats.exp >= user.stats.level * 100) {
            user.stats.level++;
            user.stats.exp = 0;
        }

        await user.save();

        res.json({
            message: `Construção de ${building} iniciada!`,
            buildQueue: user.village.buildQueue,
            resources: user.village.resources,
            stats: user.stats
        });
    } catch (error) {
        console.error('Erro ao construir:', error);
        res.status(500).json({ error: 'Erro ao iniciar construção' });
    }
});

// @route   GET /api/village/map
// @desc    Obter mapa com aldeias próximas
// @access  Private
router.get('/map', auth, async (req, res) => {
    try {
        const currentUser = await User.findById(req.userId);
        if (!currentUser) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        const { x, y } = currentUser.village.coordinates;

        // Buscar aldeias próximas (raio de 50)
        const nearbyVillages = await User.find({
            _id: { $ne: req.userId },
            'village.coordinates.x': { $gte: x - 50, $lte: x + 50 },
            'village.coordinates.y': { $gte: y - 50, $lte: y + 50 }
        }).select('username village.name village.coordinates stats.points').limit(50);

        res.json({
            myCoordinates: { x, y },
            nearbyVillages: nearbyVillages.map(v => ({
                id: v._id,
                username: v.username,
                villageName: v.village.name,
                coordinates: v.village.coordinates,
                points: v.stats.points
            }))
        });
    } catch (error) {
        console.error('Erro ao buscar mapa:', error);
        res.status(500).json({ error: 'Erro ao buscar mapa' });
    }
});

// @route   POST /api/village/daily-bonus
// @desc    Coletar bônus diário
// @access  Private
router.post('/daily-bonus', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        const now = new Date();
        const lastClaimed = user.dailyBonus.lastClaimed;

        // Verificar se já coletou hoje
        if (lastClaimed) {
            const daysDiff = Math.floor((now - lastClaimed) / (1000 * 60 * 60 * 24));
            if (daysDiff < 1) {
                return res.status(400).json({ error: 'Bônus diário já coletado hoje' });
            }

            // Verificar streak
            if (daysDiff === 1) {
                user.dailyBonus.streak++;
            } else {
                user.dailyBonus.streak = 1;
            }
        } else {
            user.dailyBonus.streak = 1;
        }

        user.dailyBonus.lastClaimed = now;

        // Dar recompensas baseadas no streak
        const streak = user.dailyBonus.streak;
        const bonus = {
            wood: 200 * streak,
            clay: 200 * streak,
            iron: 100 * streak,
            gold: Math.floor(streak / 3)
        };

        user.village.resources.wood += bonus.wood;
        user.village.resources.clay += bonus.clay;
        user.village.resources.iron += bonus.iron;
        user.village.resources.gold += bonus.gold;

        await user.save();

        res.json({
            message: 'Bônus diário coletado!',
            streak,
            bonus,
            resources: user.village.resources
        });
    } catch (error) {
        console.error('Erro ao coletar bônus:', error);
        res.status(500).json({ error: 'Erro ao coletar bônus diário' });
    }
});

module.exports = router;

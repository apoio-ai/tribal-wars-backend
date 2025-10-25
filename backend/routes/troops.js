const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// Dados das tropas
const troopData = {
    spearman: { cost: { wood: 40, clay: 25, iron: 10, population: 1 }, time: 3, attack: 10, defense: 15 },
    swordsman: { cost: { wood: 30, clay: 30, iron: 60, population: 1 }, time: 5, attack: 25, defense: 50 },
    archer: { cost: { wood: 80, clay: 30, iron: 50, population: 1 }, time: 4, attack: 15, defense: 40 },
    cavalry: { cost: { wood: 100, clay: 80, iron: 200, population: 3 }, time: 8, attack: 130, defense: 30 },
    catapult: { cost: { wood: 300, clay: 250, iron: 300, population: 5 }, time: 15, attack: 100, defense: 10 }
};

// @route   GET /api/troops
// @desc    Obter tropas do usuário
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('village.troops village.troopQueue');
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        res.json({
            troops: user.village.troops,
            troopQueue: user.village.troopQueue
        });
    } catch (error) {
        console.error('Erro ao buscar tropas:', error);
        res.status(500).json({ error: 'Erro ao buscar tropas' });
    }
});

// @route   POST /api/troops/train
// @desc    Treinar tropas
// @access  Private
router.post('/train', auth, async (req, res) => {
    const { troop, amount } = req.body;

    if (!troopData[troop]) {
        return res.status(400).json({ error: 'Tipo de tropa inválido' });
    }

    if (!amount || amount < 1 || amount > 100) {
        return res.status(400).json({ error: 'Quantidade inválida (1-100)' });
    }

    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        // Verificar se tem quartel
        if (user.village.buildings.barracks < 1) {
            return res.status(400).json({ error: 'Você precisa construir um Quartel primeiro' });
        }

        // Verificar requisitos especiais
        if (troop === 'catapult' && user.village.buildings.workshop < 1) {
            return res.status(400).json({ error: 'Você precisa construir uma Oficina para treinar Catapultas' });
        }

        const cost = troopData[troop].cost;
        const totalCost = {
            wood: cost.wood * amount,
            clay: cost.clay * amount,
            iron: cost.iron * amount,
            population: cost.population * amount
        };

        // Verificar recursos
        if (user.village.resources.wood < totalCost.wood ||
            user.village.resources.clay < totalCost.clay ||
            user.village.resources.iron < totalCost.iron) {
            return res.status(400).json({ error: 'Recursos insuficientes' });
        }

        // Verificar população
        const maxPopulation = user.village.buildings.farm * 10;
        const currentPopulation = Object.entries(user.village.troops).reduce((sum, [troopType, count]) => {
            return sum + (count * troopData[troopType].cost.population);
        }, 0);

        if (currentPopulation + totalCost.population > maxPopulation) {
            return res.status(400).json({ error: 'População insuficiente. Construa mais Fazendas!' });
        }

        // Subtrair recursos
        user.village.resources.wood -= totalCost.wood;
        user.village.resources.clay -= totalCost.clay;
        user.village.resources.iron -= totalCost.iron;

        // Adicionar à fila de treino
        const trainTime = troopData[troop].time;
        const completesAt = new Date(Date.now() + (trainTime * amount * 1000)); // segundos

        user.village.troopQueue.push({
            troop,
            amount,
            completesAt
        });

        // Adicionar EXP
        user.stats.exp += amount * 2;
        if (user.stats.exp >= user.stats.level * 100) {
            user.stats.level++;
            user.stats.exp = 0;
        }

        await user.save();

        res.json({
            message: `Treino de ${amount}x ${troop} iniciado!`,
            troopQueue: user.village.troopQueue,
            resources: user.village.resources,
            stats: user.stats
        });
    } catch (error) {
        console.error('Erro ao treinar tropas:', error);
        res.status(500).json({ error: 'Erro ao treinar tropas' });
    }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Battle = require('../models/Battle');
const auth = require('../middleware/auth');

// Dados das tropas (para cálculos de combate)
const troopData = {
    spearman: { attack: 10, defense: 15, population: 1 },
    swordsman: { attack: 25, defense: 50, population: 1 },
    archer: { attack: 15, defense: 40, population: 1 },
    cavalry: { attack: 130, defense: 30, population: 3 },
    catapult: { attack: 100, defense: 10, population: 5 }
};

// Aldeias NPC para atacar
const npcVillages = [
    { name: 'Aldeia do Norte', difficulty: 1, troops: { spearman: 3, swordsman: 1 }, loot: 400 },
    { name: 'Aldeia do Leste', difficulty: 2, troops: { spearman: 6, swordsman: 3, archer: 2 }, loot: 800 },
    { name: 'Aldeia do Sul', difficulty: 3, troops: { spearman: 10, swordsman: 5, archer: 4, cavalry: 1 }, loot: 1200 },
    { name: 'Fortaleza do Oeste', difficulty: 5, troops: { spearman: 15, swordsman: 10, archer: 8, cavalry: 3 }, loot: 2000 }
];

// Simular batalha
function simulateBattle(attackerTroops, defenderTroops, defenderWallLevel = 0) {
    // Calcular poder de ataque
    let attackPower = 0;
    Object.entries(attackerTroops).forEach(([troop, count]) => {
        attackPower += troopData[troop].attack * count;
    });

    // Calcular poder de defesa (com bônus de muralha)
    let defensePower = 0;
    Object.entries(defenderTroops).forEach(([troop, count]) => {
        defensePower += troopData[troop].defense * count;
    });
    defensePower *= (1 + defenderWallLevel * 0.05); // +5% por nível de muralha

    // Adicionar aleatoriedade (±20%)
    attackPower *= (0.8 + Math.random() * 0.4);
    defensePower *= (0.8 + Math.random() * 0.4);

    // Determinar vencedor
    const winner = attackPower > defensePower ? 'attacker' : 'defender';

    // Calcular perdas
    const attackerLossRate = winner === 'attacker' ? 0.3 : 0.8;
    const defenderLossRate = winner === 'attacker' ? 0.8 : 0.3;

    const attackerLosses = {};
    const defenderLosses = {};

    Object.entries(attackerTroops).forEach(([troop, count]) => {
        attackerLosses[troop] = Math.floor(count * attackerLossRate * (0.8 + Math.random() * 0.4));
    });

    Object.entries(defenderTroops).forEach(([troop, count]) => {
        defenderLosses[troop] = Math.floor(count * defenderLossRate * (0.8 + Math.random() * 0.4));
    });

    return { winner, attackerLosses, defenderLosses, attackPower, defensePower };
}

// @route   POST /api/battle/attack-npc
// @desc    Atacar aldeia NPC
// @access  Private
router.post('/attack-npc', auth, async (req, res) => {
    const { villageIndex, troops } = req.body;

    if (villageIndex === undefined || !npcVillages[villageIndex]) {
        return res.status(400).json({ error: 'Aldeia inválida' });
    }

    if (!troops || typeof troops !== 'object') {
        return res.status(400).json({ error: 'Tropas inválidas' });
    }

    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }

        // Verificar se tem as tropas
        for (const [troop, count] of Object.entries(troops)) {
            if (count > 0 && user.village.troops[troop] < count) {
                return res.status(400).json({ error: `Você não tem ${count}x ${troop}` });
            }
        }

        // Verificar se enviou pelo menos 1 tropa
        const totalTroops = Object.values(troops).reduce((sum, count) => sum + count, 0);
        if (totalTroops === 0) {
            return res.status(400).json({ error: 'Você precisa enviar pelo menos 1 tropa' });
        }

        const npc = npcVillages[villageIndex];

        // Simular batalha
        const battleResult = simulateBattle(troops, npc.troops, 0);

        // Calcular saque
        let loot = { wood: 0, clay: 0, iron: 0, gold: 0 };
        if (battleResult.winner === 'attacker') {
            loot = {
                wood: Math.floor(npc.loot * 0.4),
                clay: Math.floor(npc.loot * 0.4),
                iron: Math.floor(npc.loot * 0.2),
                gold: Math.floor(npc.difficulty)
            };
        }

        // Atualizar tropas do atacante
        for (const [troop, losses] of Object.entries(battleResult.attackerLosses)) {
            user.village.troops[troop] -= losses;
            if (user.village.troops[troop] < 0) user.village.troops[troop] = 0;
        }

        // Adicionar recursos saqueados
        if (battleResult.winner === 'attacker') {
            user.village.resources.wood += loot.wood;
            user.village.resources.clay += loot.clay;
            user.village.resources.iron += loot.iron;
            user.village.resources.gold += loot.gold;
            user.stats.attacksWon++;
            user.stats.resourcesLooted += loot.wood + loot.clay + loot.iron;

            // Adicionar à lista de aldeias conquistadas
            user.conqueredVillages.push({
                name: npc.name,
                conqueredAt: new Date(),
                loot: loot.wood + loot.clay + loot.iron
            });
        } else {
            user.stats.attacksLost++;
        }

        // Atualizar estatísticas
        const totalDefenderLosses = Object.values(battleResult.defenderLosses).reduce((sum, count) => sum + count, 0);
        user.stats.troopsKilled += totalDefenderLosses;
        const totalAttackerLosses = Object.values(battleResult.attackerLosses).reduce((sum, count) => sum + count, 0);
        user.stats.troopsLost += totalAttackerLosses;

        // Adicionar EXP
        const expGain = battleResult.winner === 'attacker' ? 50 : 10;
        user.stats.exp += expGain;
        if (user.stats.exp >= user.stats.level * 100) {
            user.stats.level++;
            user.stats.exp = 0;
        }

        // Calcular pontos
        user.calculatePoints();

        await user.save();

        // Salvar batalha no histórico
        const battle = new Battle({
            attacker: user._id,
            attackerName: user.username,
            defenderName: npc.name,
            isNPC: true,
            attackerTroops: troops,
            defenderTroops: npc.troops,
            attackerLosses: battleResult.attackerLosses,
            defenderLosses: battleResult.defenderLosses,
            winner: battleResult.winner,
            loot,
            attackerPoints: Math.floor(battleResult.attackPower),
            defenderPoints: Math.floor(battleResult.defensePower)
        });

        await battle.save();

        res.json({
            message: battleResult.winner === 'attacker' ? '🎉 Vitória!' : '😢 Derrota!',
            battle: {
                winner: battleResult.winner,
                attackerLosses: battleResult.attackerLosses,
                defenderLosses: battleResult.defenderLosses,
                loot: battleResult.winner === 'attacker' ? loot : null,
                attackPower: Math.floor(battleResult.attackPower),
                defensePower: Math.floor(battleResult.defensePower)
            },
            troops: user.village.troops,
            resources: user.village.resources,
            stats: user.stats
        });
    } catch (error) {
        console.error('Erro na batalha:', error);
        res.status(500).json({ error: 'Erro ao processar batalha' });
    }
});

// @route   POST /api/battle/attack-player
// @desc    Atacar outro jogador
// @access  Private
router.post('/attack-player', auth, async (req, res) => {
    const { defenderId, troops } = req.body;

    if (!defenderId || !troops) {
        return res.status(400).json({ error: 'Dados inválidos' });
    }

    try {
        const attacker = await User.findById(req.userId);
        const defender = await User.findById(defenderId);

        if (!attacker || !defender) {
            return res.status(404).json({ error: 'Jogador não encontrado' });
        }

        if (attacker._id.equals(defender._id)) {
            return res.status(400).json({ error: 'Você não pode atacar a si mesmo!' });
        }

        // Verificar tropas
        for (const [troop, count] of Object.entries(troops)) {
            if (count > 0 && attacker.village.troops[troop] < count) {
                return res.status(400).json({ error: `Você não tem ${count}x ${troop}` });
            }
        }

        const totalTroops = Object.values(troops).reduce((sum, count) => sum + count, 0);
        if (totalTroops === 0) {
            return res.status(400).json({ error: 'Você precisa enviar pelo menos 1 tropa' });
        }

        // Simular batalha
        const wallLevel = defender.village.buildings.wall || 0;
        const battleResult = simulateBattle(troops, defender.village.troops, wallLevel);

        // Calcular saque
        let loot = { wood: 0, clay: 0, iron: 0, gold: 0 };
        if (battleResult.winner === 'attacker') {
            const lootPercentage = 0.3; // 30% dos recursos do defensor
            loot = {
                wood: Math.floor(defender.village.resources.wood * lootPercentage),
                clay: Math.floor(defender.village.resources.clay * lootPercentage),
                iron: Math.floor(defender.village.resources.iron * lootPercentage),
                gold: Math.floor(defender.village.resources.gold * lootPercentage)
            };

            // Limitar saque pela capacidade de transporte
            const maxCarry = totalTroops * 50;
            const totalLoot = loot.wood + loot.clay + loot.iron;
            if (totalLoot > maxCarry) {
                const ratio = maxCarry / totalLoot;
                loot.wood = Math.floor(loot.wood * ratio);
                loot.clay = Math.floor(loot.clay * ratio);
                loot.iron = Math.floor(loot.iron * ratio);
            }
        }

        // Atualizar atacante
        for (const [troop, losses] of Object.entries(battleResult.attackerLosses)) {
            attacker.village.troops[troop] -= losses;
            if (attacker.village.troops[troop] < 0) attacker.village.troops[troop] = 0;
        }

        if (battleResult.winner === 'attacker') {
            attacker.village.resources.wood += loot.wood;
            attacker.village.resources.clay += loot.clay;
            attacker.village.resources.iron += loot.iron;
            attacker.village.resources.gold += loot.gold;
            attacker.stats.attacksWon++;
            attacker.stats.resourcesLooted += loot.wood + loot.clay + loot.iron;
        } else {
            attacker.stats.attacksLost++;
        }

        const totalDefenderLosses = Object.values(battleResult.defenderLosses).reduce((sum, count) => sum + count, 0);
        attacker.stats.troopsKilled += totalDefenderLosses;
        const totalAttackerLosses = Object.values(battleResult.attackerLosses).reduce((sum, count) => sum + count, 0);
        attacker.stats.troopsLost += totalAttackerLosses;

        attacker.stats.exp += battleResult.winner === 'attacker' ? 100 : 20;
        if (attacker.stats.exp >= attacker.stats.level * 100) {
            attacker.stats.level++;
            attacker.stats.exp = 0;
        }

        attacker.calculatePoints();

        // Atualizar defensor
        for (const [troop, losses] of Object.entries(battleResult.defenderLosses)) {
            defender.village.troops[troop] -= losses;
            if (defender.village.troops[troop] < 0) defender.village.troops[troop] = 0;
        }

        if (battleResult.winner === 'attacker') {
            defender.village.resources.wood -= loot.wood;
            defender.village.resources.clay -= loot.clay;
            defender.village.resources.iron -= loot.iron;
            defender.village.resources.gold -= loot.gold;
            defender.stats.defensesLost++;
        } else {
            defender.stats.defensesWon++;
        }

        defender.stats.troopsKilled += totalAttackerLosses;
        defender.stats.troopsLost += totalDefenderLosses;
        defender.calculatePoints();

        await attacker.save();
        await defender.save();

        // Salvar batalha
        const battle = new Battle({
            attacker: attacker._id,
            attackerName: attacker.username,
            defender: defender._id,
            defenderName: defender.username,
            isNPC: false,
            attackerTroops: troops,
            defenderTroops: Object.assign({}, defender.village.troops),
            attackerLosses: battleResult.attackerLosses,
            defenderLosses: battleResult.defenderLosses,
            winner: battleResult.winner,
            loot,
            attackerPoints: Math.floor(battleResult.attackPower),
            defenderPoints: Math.floor(battleResult.defensePower)
        });

        await battle.save();

        res.json({
            message: battleResult.winner === 'attacker' ? '🎉 Vitória contra ' + defender.username + '!' : '😢 Derrota contra ' + defender.username,
            battle: {
                winner: battleResult.winner,
                attackerLosses: battleResult.attackerLosses,
                defenderLosses: battleResult.defenderLosses,
                loot: battleResult.winner === 'attacker' ? loot : null,
                attackPower: Math.floor(battleResult.attackPower),
                defensePower: Math.floor(battleResult.defensePower)
            },
            troops: attacker.village.troops,
            resources: attacker.village.resources,
            stats: attacker.stats
        });
    } catch (error) {
        console.error('Erro na batalha PvP:', error);
        res.status(500).json({ error: 'Erro ao processar batalha' });
    }
});

// @route   GET /api/battle/history
// @desc    Obter histórico de batalhas
// @access  Private
router.get('/history', auth, async (req, res) => {
    try {
        const battles = await Battle.find({
            $or: [
                { attacker: req.userId },
                { defender: req.userId }
            ]
        }).sort({ createdAt: -1 }).limit(20);

        res.json({ battles });
    } catch (error) {
        console.error('Erro ao buscar histórico:', error);
        res.status(500).json({ error: 'Erro ao buscar histórico de batalhas' });
    }
});

// @route   GET /api/battle/npc-villages
// @desc    Obter lista de aldeias NPC
// @access  Private
router.get('/npc-villages', auth, (req, res) => {
    res.json({ villages: npcVillages });
});

module.exports = router;

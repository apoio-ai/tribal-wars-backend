const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// @route   GET /api/ranking/points
// @desc    Ranking por pontos
// @access  Private
router.get('/points', auth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        
        const topPlayers = await User.find()
            .sort({ 'stats.points': -1 })
            .limit(limit)
            .select('username village.name stats.points stats.level conqueredVillages');

        // Encontrar posição do usuário atual
        const userRank = await User.countDocuments({ 'stats.points': { $gt: 0 } });
        const currentUser = await User.findById(req.userId).select('stats.points');
        const myRank = await User.countDocuments({ 
            'stats.points': { $gt: currentUser.stats.points } 
        }) + 1;

        res.json({
            ranking: topPlayers.map((player, index) => ({
                rank: index + 1,
                username: player.username,
                villageName: player.village.name,
                points: player.stats.points,
                level: player.stats.level,
                conqueredVillages: player.conqueredVillages.length
            })),
            myRank,
            totalPlayers: userRank
        });
    } catch (error) {
        console.error('Erro ao buscar ranking:', error);
        res.status(500).json({ error: 'Erro ao buscar ranking' });
    }
});

// @route   GET /api/ranking/attackers
// @desc    Ranking por ataques vencidos
// @access  Private
router.get('/attackers', auth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        
        const topAttackers = await User.find()
            .sort({ 'stats.attacksWon': -1 })
            .limit(limit)
            .select('username stats.attacksWon stats.troopsKilled stats.resourcesLooted');

        const currentUser = await User.findById(req.userId).select('stats.attacksWon');
        const myRank = await User.countDocuments({ 
            'stats.attacksWon': { $gt: currentUser.stats.attacksWon } 
        }) + 1;

        res.json({
            ranking: topAttackers.map((player, index) => ({
                rank: index + 1,
                username: player.username,
                attacksWon: player.stats.attacksWon,
                troopsKilled: player.stats.troopsKilled,
                resourcesLooted: player.stats.resourcesLooted
            })),
            myRank
        });
    } catch (error) {
        console.error('Erro ao buscar ranking de atacantes:', error);
        res.status(500).json({ error: 'Erro ao buscar ranking' });
    }
});

// @route   GET /api/ranking/defenders
// @desc    Ranking por defesas vencidas
// @access  Private
router.get('/defenders', auth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        
        const topDefenders = await User.find()
            .sort({ 'stats.defensesWon': -1 })
            .limit(limit)
            .select('username stats.defensesWon stats.troopsKilled village.buildings.wall');

        const currentUser = await User.findById(req.userId).select('stats.defensesWon');
        const myRank = await User.countDocuments({ 
            'stats.defensesWon': { $gt: currentUser.stats.defensesWon } 
        }) + 1;

        res.json({
            ranking: topDefenders.map((player, index) => ({
                rank: index + 1,
                username: player.username,
                defensesWon: player.stats.defensesWon,
                troopsKilled: player.stats.troopsKilled,
                wallLevel: player.village.buildings.wall
            })),
            myRank
        });
    } catch (error) {
        console.error('Erro ao buscar ranking de defensores:', error);
        res.status(500).json({ error: 'Erro ao buscar ranking' });
    }
});

// @route   GET /api/ranking/level
// @desc    Ranking por nível
// @access  Private
router.get('/level', auth, async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        
        const topLevels = await User.find()
            .sort({ 'stats.level': -1, 'stats.exp': -1 })
            .limit(limit)
            .select('username stats.level stats.exp stats.points');

        const currentUser = await User.findById(req.userId).select('stats.level stats.exp');
        const myRank = await User.countDocuments({ 
            $or: [
                { 'stats.level': { $gt: currentUser.stats.level } },
                { 
                    'stats.level': currentUser.stats.level,
                    'stats.exp': { $gt: currentUser.stats.exp }
                }
            ]
        }) + 1;

        res.json({
            ranking: topLevels.map((player, index) => ({
                rank: index + 1,
                username: player.username,
                level: player.stats.level,
                exp: player.stats.exp,
                points: player.stats.points
            })),
            myRank
        });
    } catch (error) {
        console.error('Erro ao buscar ranking de níveis:', error);
        res.status(500).json({ error: 'Erro ao buscar ranking' });
    }
});

module.exports = router;

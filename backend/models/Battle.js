const mongoose = require('mongoose');

const battleSchema = new mongoose.Schema({
    attacker: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    attackerName: String,
    defender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    defenderName: String,
    isNPC: {
        type: Boolean,
        default: false
    },
    attackerTroops: {
        spearman: { type: Number, default: 0 },
        swordsman: { type: Number, default: 0 },
        archer: { type: Number, default: 0 },
        cavalry: { type: Number, default: 0 },
        catapult: { type: Number, default: 0 }
    },
    defenderTroops: {
        spearman: { type: Number, default: 0 },
        swordsman: { type: Number, default: 0 },
        archer: { type: Number, default: 0 },
        cavalry: { type: Number, default: 0 },
        catapult: { type: Number, default: 0 }
    },
    attackerLosses: {
        spearman: { type: Number, default: 0 },
        swordsman: { type: Number, default: 0 },
        archer: { type: Number, default: 0 },
        cavalry: { type: Number, default: 0 },
        catapult: { type: Number, default: 0 }
    },
    defenderLosses: {
        spearman: { type: Number, default: 0 },
        swordsman: { type: Number, default: 0 },
        archer: { type: Number, default: 0 },
        cavalry: { type: Number, default: 0 },
        catapult: { type: Number, default: 0 }
    },
    winner: {
        type: String,
        enum: ['attacker', 'defender'],
        required: true
    },
    loot: {
        wood: { type: Number, default: 0 },
        clay: { type: Number, default: 0 },
        iron: { type: Number, default: 0 },
        gold: { type: Number, default: 0 }
    },
    attackerPoints: {
        type: Number,
        default: 0
    },
    defenderPoints: {
        type: Number,
        default: 0
    },
    battleLog: [{
        round: Number,
        description: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index para queries rápidas
battleSchema.index({ attacker: 1, createdAt: -1 });
battleSchema.index({ defender: 1, createdAt: -1 });

module.exports = mongoose.model('Battle', battleSchema);

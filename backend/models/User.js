const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        minlength: 3,
        maxlength: 20
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    village: {
        name: {
            type: String,
            default: 'Minha Aldeia'
        },
        resources: {
            wood: { type: Number, default: 1000 },
            clay: { type: Number, default: 1000 },
            iron: { type: Number, default: 600 },
            gold: { type: Number, default: 50 }
        },
        buildings: {
            headquarters: { type: Number, default: 1 },
            barracks: { type: Number, default: 0 },
            lumbermill: { type: Number, default: 1 },
            claypit: { type: Number, default: 1 },
            ironmine: { type: Number, default: 1 },
            warehouse: { type: Number, default: 1 },
            farm: { type: Number, default: 1 },
            market: { type: Number, default: 0 },
            workshop: { type: Number, default: 0 },
            wall: { type: Number, default: 0 }
        },
        troops: {
            spearman: { type: Number, default: 0 },
            swordsman: { type: Number, default: 0 },
            archer: { type: Number, default: 0 },
            cavalry: { type: Number, default: 0 },
            catapult: { type: Number, default: 0 }
        },
        buildQueue: [{
            building: String,
            level: Number,
            completesAt: Date
        }],
        troopQueue: [{
            troop: String,
            amount: Number,
            completesAt: Date
        }],
        coordinates: {
            x: { type: Number, default: 0 },
            y: { type: Number, default: 0 }
        }
    },
    stats: {
        level: { type: Number, default: 1 },
        exp: { type: Number, default: 0 },
        points: { type: Number, default: 0 },
        attacksWon: { type: Number, default: 0 },
        attacksLost: { type: Number, default: 0 },
        defensesWon: { type: Number, default: 0 },
        defensesLost: { type: Number, default: 0 },
        troopsKilled: { type: Number, default: 0 },
        troopsLost: { type: Number, default: 0 },
        resourcesLooted: { type: Number, default: 0 }
    },
    conqueredVillages: [{
        name: String,
        conqueredAt: Date,
        loot: Number
    }],
    missions: [{
        id: String,
        completed: Boolean,
        completedAt: Date
    }],
    achievements: [{
        id: String,
        unlockedAt: Date
    }],
    dailyBonus: {
        lastClaimed: Date,
        streak: { type: Number, default: 0 }
    },
    lastResourceUpdate: {
        type: Date,
        default: Date.now
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    lastLogin: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Hash password antes de salvar
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Método para comparar passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Método para calcular pontuação
userSchema.methods.calculatePoints = function() {
    let points = 0;
    
    // Pontos por edifícios
    Object.values(this.village.buildings).forEach(level => {
        points += level * 10;
    });
    
    // Pontos por tropas
    points += this.village.troops.spearman * 1;
    points += this.village.troops.swordsman * 2;
    points += this.village.troops.archer * 2;
    points += this.village.troops.cavalry * 5;
    points += this.village.troops.catapult * 8;
    
    // Pontos por aldeias conquistadas
    points += this.conqueredVillages.length * 100;
    
    this.stats.points = points;
    return points;
};

// Atribuir coordenadas aleatórias ao criar usuário
userSchema.pre('save', function(next) {
    if (this.isNew) {
        this.village.coordinates.x = Math.floor(Math.random() * 1000);
        this.village.coordinates.y = Math.floor(Math.random() * 1000);
    }
    next();
});

module.exports = mongoose.model('User', userSchema);

const User = require('../models/User');

const events = [
    {
        name: 'Bônus de Produção',
        description: 'Produção de recursos +50% por 1 hora!',
        effect: async (user) => {
            // Este é um exemplo - no jogo real você implementaria isso de forma diferente
            user.village.resources.wood += 500;
            user.village.resources.clay += 500;
            user.village.resources.iron += 300;
        }
    },
    {
        name: 'Comerciante Viajante',
        description: 'Um comerciante chegou! +100 ouro grátis!',
        effect: async (user) => {
            user.village.resources.gold += 100;
        }
    },
    {
        name: 'Festivais da Aldeia',
        description: 'Ganhe +200 EXP!',
        effect: async (user) => {
            user.stats.exp += 200;
            if (user.stats.exp >= user.stats.level * 100) {
                const levelUps = Math.floor(user.stats.exp / (user.stats.level * 100));
                user.stats.level += levelUps;
                user.stats.exp = user.stats.exp % (user.stats.level * 100);
            }
        }
    },
    {
        name: 'Recrutas Voluntários',
        description: '+5 Lanceiros juntaram-se ao seu exército!',
        effect: async (user) => {
            user.village.troops.spearman += 5;
        }
    },
    {
        name: 'Descoberta de Mina',
        description: '+1000 de cada recurso!',
        effect: async (user) => {
            user.village.resources.wood += 1000;
            user.village.resources.clay += 1000;
            user.village.resources.iron += 1000;
        }
    }
];

async function triggerRandomEvents() {
    try {
        // 30% chance de um evento acontecer
        if (Math.random() > 0.3) {
            return;
        }

        const randomEvent = events[Math.floor(Math.random() * events.length)];
        
        // Selecionar 20% dos jogadores ativos (logados nos últimos 3 dias)
        const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
        const activeUsers = await User.find({ lastLogin: { $gte: threeDaysAgo } });
        
        if (activeUsers.length === 0) {
            return;
        }

        const luckyPlayers = Math.ceil(activeUsers.length * 0.2);
        const selectedPlayers = [];
        
        // Selecionar jogadores aleatórios
        for (let i = 0; i < luckyPlayers && i < activeUsers.length; i++) {
            const randomIndex = Math.floor(Math.random() * activeUsers.length);
            selectedPlayers.push(activeUsers[randomIndex]);
        }

        // Aplicar evento
        let count = 0;
        for (const user of selectedPlayers) {
            await randomEvent.effect(user);
            await user.save();
            count++;
        }

        console.log(`🎉 [${new Date().toLocaleTimeString()}] Evento "${randomEvent.name}" ativado para ${count} jogadores!`);
    } catch (error) {
        console.error('❌ Erro ao acionar eventos aleatórios:', error);
    }
}

module.exports = { triggerRandomEvents };

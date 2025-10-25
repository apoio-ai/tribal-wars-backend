const User = require('../models/User');

// Produção por nível
const productionRates = {
    lumbermill: 30,
    claypit: 30,
    ironmine: 20
};

async function updateResources() {
    try {
        const users = await User.find();
        
        for (const user of users) {
            const now = Date.now();
            const lastUpdate = user.lastResourceUpdate.getTime();
            const minutesPassed = (now - lastUpdate) / (1000 * 60);

            if (minutesPassed >= 1) {
                // Calcular produção
                const woodProduction = Math.floor(productionRates.lumbermill * user.village.buildings.lumbermill * 1.2 * minutesPassed);
                const clayProduction = Math.floor(productionRates.claypit * user.village.buildings.claypit * 1.2 * minutesPassed);
                const ironProduction = Math.floor(productionRates.ironmine * user.village.buildings.ironmine * 1.2 * minutesPassed);

                // Calcular capacidade máxima
                const maxCapacity = user.village.buildings.warehouse * 1000 * 1.5;

                // Adicionar recursos (respeitando limite)
                user.village.resources.wood = Math.min(user.village.resources.wood + woodProduction, maxCapacity);
                user.village.resources.clay = Math.min(user.village.resources.clay + clayProduction, maxCapacity);
                user.village.resources.iron = Math.min(user.village.resources.iron + ironProduction, maxCapacity);

                user.lastResourceUpdate = new Date();
                await user.save();
            }
        }

        console.log(`✅ [${new Date().toLocaleTimeString()}] Recursos atualizados para ${users.length} jogadores`);
    } catch (error) {
        console.error('❌ Erro ao atualizar recursos:', error);
    }
}

module.exports = { updateResources };

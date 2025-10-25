const User = require('../models/User');

async function updateBuildings() {
    try {
        const users = await User.find({ 'village.buildQueue.0': { $exists: true } });
        
        let completedCount = 0;

        for (const user of users) {
            const now = new Date();
            const completedBuildings = [];

            for (let i = 0; i < user.village.buildQueue.length; i++) {
                const build = user.village.buildQueue[i];
                
                if (build.completesAt <= now) {
                    // Completar construção
                    user.village.buildings[build.building] = build.level;
                    completedBuildings.push(build);
                    completedCount++;

                    // Adicionar EXP de conclusão
                    user.stats.exp += 15;
                    if (user.stats.exp >= user.stats.level * 100) {
                        user.stats.level++;
                        user.stats.exp = 0;
                    }

                    // Recalcular pontos
                    user.calculatePoints();
                }
            }

            // Remover construções completadas da fila
            if (completedBuildings.length > 0) {
                user.village.buildQueue = user.village.buildQueue.filter(
                    build => build.completesAt > now
                );
                await user.save();
            }
        }

        if (completedCount > 0) {
            console.log(`✅ [${new Date().toLocaleTimeString()}] ${completedCount} construções completadas`);
        }
    } catch (error) {
        console.error('❌ Erro ao atualizar construções:', error);
    }
}

module.exports = { updateBuildings };

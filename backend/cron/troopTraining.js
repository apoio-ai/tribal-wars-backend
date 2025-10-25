const User = require('../models/User');

async function updateTroops() {
    try {
        const users = await User.find({ 'village.troopQueue.0': { $exists: true } });
        
        let completedCount = 0;

        for (const user of users) {
            const now = new Date();
            const completedTraining = [];

            for (let i = 0; i < user.village.troopQueue.length; i++) {
                const training = user.village.troopQueue[i];
                
                if (training.completesAt <= now) {
                    // Adicionar tropas
                    user.village.troops[training.troop] += training.amount;
                    completedTraining.push(training);
                    completedCount++;

                    // Adicionar EXP de conclusão
                    user.stats.exp += training.amount * 3;
                    if (user.stats.exp >= user.stats.level * 100) {
                        user.stats.level++;
                        user.stats.exp = 0;
                    }

                    // Recalcular pontos
                    user.calculatePoints();
                }
            }

            // Remover treinos completados da fila
            if (completedTraining.length > 0) {
                user.village.troopQueue = user.village.troopQueue.filter(
                    training => training.completesAt > now
                );
                await user.save();
            }
        }

        if (completedCount > 0) {
            console.log(`✅ [${new Date().toLocaleTimeString()}] ${completedCount} treinos de tropas completados`);
        }
    } catch (error) {
        console.error('❌ Erro ao atualizar tropas:', error);
    }
}

module.exports = { updateTroops };

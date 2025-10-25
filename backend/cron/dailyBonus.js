const User = require('../models/User');

async function resetDailyBonus() {
    try {
        console.log(`🔄 [${new Date().toLocaleTimeString()}] Resetando bônus diário para todos os jogadores...`);
        
        // Não precisa fazer nada aqui - o reset é verificado quando o usuário tenta coletar
        // Mas podemos usar para limpar streaks de jogadores inativos
        
        const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
        
        const result = await User.updateMany(
            {
                'dailyBonus.lastClaimed': { $lt: threeDaysAgo },
                'dailyBonus.streak': { $gt: 0 }
            },
            {
                $set: { 'dailyBonus.streak': 0 }
            }
        );

        if (result.modifiedCount > 0) {
            console.log(`✅ [${new Date().toLocaleTimeString()}] ${result.modifiedCount} streaks resetados por inatividade`);
        }
    } catch (error) {
        console.error('❌ Erro ao resetar bônus diário:', error);
    }
}

module.exports = { resetDailyBonus };

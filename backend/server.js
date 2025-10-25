require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cron = require('node-cron');

// Importar rotas
const authRoutes = require('./routes/auth');
const villageRoutes = require('./routes/village');
const troopsRoutes = require('./routes/troops');
const battleRoutes = require('./routes/battle');
const rankingRoutes = require('./routes/ranking');

// Importar cron jobs
const { updateResources } = require('./cron/resourceProduction');
const { updateBuildings } = require('./cron/buildingUpdater');
const { updateTroops } = require('./cron/troopTraining');
const { resetDailyBonus } = require('./cron/dailyBonus');
const { triggerRandomEvents } = require('./cron/randomEvents');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
    origin: process.env.FRONTEND_URL || '*',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Conectar ao MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tribalwars', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => {
    console.log('✅ Conectado ao MongoDB!');
    startCronJobs();
})
.catch((err) => console.error('❌ Erro ao conectar MongoDB:', err));

// Rotas
app.get('/', (req, res) => {
    res.json({ 
        message: '⚔️ Tribal Wars API está rodando!',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            village: '/api/village',
            troops: '/api/troops',
            battle: '/api/battle',
            ranking: '/api/ranking'
        }
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/village', villageRoutes);
app.use('/api/troops', troopsRoutes);
app.use('/api/battle', battleRoutes);
app.use('/api/ranking', rankingRoutes);

// Cron Jobs
function startCronJobs() {
    console.log('🕐 Iniciando Cron Jobs...');
    
    // A cada 1 minuto: Atualizar recursos
    cron.schedule('* * * * *', () => {
        updateResources();
    });
    
    // A cada 1 minuto: Atualizar construções e tropas
    cron.schedule('* * * * *', () => {
        updateBuildings();
        updateTroops();
    });
    
    // A cada 30 minutos: Eventos aleatórios
    cron.schedule('*/30 * * * *', () => {
        triggerRandomEvents();
    });
    
    // Todo dia às 00:00: Reset bônus diário
    cron.schedule('0 0 * * *', () => {
        resetDailyBonus();
    });
    
    console.log('✅ Cron Jobs iniciados com sucesso!');
}

// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        error: 'Algo deu errado!',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// 404 Handler
app.use((req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
    console.log(`📍 http://localhost:${PORT}`);
});

module.exports = app;

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'tribal_wars_secret_key_2024';

module.exports = (req, res, next) => {
    // Obter token do header
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
        return res.status(401).json({ error: 'Acesso negado. Token não fornecido.' });
    }

    try {
        // Verificar token
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Token inválido ou expirado' });
    }
};

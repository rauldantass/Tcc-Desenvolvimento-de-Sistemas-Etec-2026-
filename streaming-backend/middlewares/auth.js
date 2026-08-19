require('dotenv').config();
const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET; 

// VERIFICA SE ESTA LOGADO
const verificarToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).json({ error: 'nenhum token fornecido' });

    jwt.verify(token.split(' ')[1], SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ error: 'token inválido' });
        req.user = decoded; 
        next();
    });
};

// VERIFICA SE É ESCOLA
const isEscola = (req, res, next) => {
    if (req.user.papel !== 'escola') return res.status(403).json({ error: 'acesso negado. apenas escolas.' });
    next();
};

// VERIFICA SE É PROFESSOR
const isProfessor = (req, res, next) => {
    if (req.user.papel !== 'professor') return res.status(403).json({ error: 'acesso negado. apenas professores.' });
    next();
};

// VERIFICA SE É ADMIN
const isAdmin = (req, res, next) => {
    if (req.user.papel !== 'admin') return res.status(403).json({ error: 'acesso negado. apenas admins.' });
    next();
};

module.exports = { verificarToken, isEscola, isProfessor, isAdmin, SECRET };

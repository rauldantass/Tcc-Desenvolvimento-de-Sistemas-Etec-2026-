// ROTAS: MEU CURSO (DASHBOARD DO ALUNO)

const express = require('express');
const router = express.Router();
const { verificarToken } = require('../middlewares/auth');
const { meuCurso } = require('../controllers/usuarioController');

router.get('/', verificarToken, meuCurso);

module.exports = router;

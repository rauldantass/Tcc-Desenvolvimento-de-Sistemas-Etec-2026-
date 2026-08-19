// ROTAS: CURSOS (ROTA GERAL)

const express = require('express');
const router = express.Router();
const { verificarToken } = require('../middlewares/auth');
const { listarCursosDaEscola, listarMeusCursos } = require('../controllers/cursoController');

router.get('/', verificarToken, listarCursosDaEscola);
router.get('/meus', verificarToken, listarMeusCursos);

module.exports = router;

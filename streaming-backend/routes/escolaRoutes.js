// ROTAS: ESCOLA

const express = require('express');
const router = express.Router();
const { verificarToken, isEscola } = require('../middlewares/auth');
const escolaController = require('../controllers/escolaController');

// USUÁRIOS DA ESCOLA
router.get('/usuarios', verificarToken, isEscola, escolaController.listarUsuarios);
router.post('/usuarios', verificarToken, isEscola, escolaController.cadastrarUsuario);
router.delete('/usuarios/:id', verificarToken, isEscola, escolaController.excluirUsuario);

// CURSOS DA ESCOLA
router.post('/cursos', verificarToken, isEscola, escolaController.cadastrarCurso);
router.delete('/cursos/:id', verificarToken, isEscola, escolaController.excluirCurso);

module.exports = router;

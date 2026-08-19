// ROTAS: ADMINISTRADOR (SISTEMA)

const express = require('express');
const router = express.Router();
const { verificarToken, isAdmin } = require('../middlewares/auth');
const adminController = require('../controllers/adminController');

// CRIAÇÃO DE ADMIN (protegida por ADMIN_KEY, não por token, pois pode ser o primeiro admin)
router.post('/criar', adminController.criarAdmin);

// ESCOLAS
router.get('/escolas', verificarToken, isAdmin, adminController.listarEscolas);
router.post('/escolas', verificarToken, isAdmin, adminController.cadastrarEscola);
router.delete('/escolas/:id', verificarToken, isAdmin, adminController.excluirEscola);

// CURSOS
router.get('/cursos', verificarToken, isAdmin, adminController.listarCursos);
router.post('/cursos', verificarToken, isAdmin, adminController.cadastrarCurso);
router.delete('/cursos/:id', verificarToken, isAdmin, adminController.excluirCurso);

// VÍDEOS
router.get('/videos', verificarToken, isAdmin, adminController.listarVideos);
router.delete('/videos/:id', verificarToken, isAdmin, adminController.excluirVideo);

// USUÁRIOS (DE TODAS AS ESCOLAS)
router.get('/usuarios', verificarToken, isAdmin, adminController.listarUsuarios);
router.delete('/usuarios/:id', verificarToken, isAdmin, adminController.excluirUsuario);

module.exports = router;

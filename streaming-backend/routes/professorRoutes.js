// ROTAS: PERFIL DO PROFESSOR

const express = require('express');
const router = express.Router();
const { verificarToken } = require('../middlewares/auth');
const { uploadBanner } = require('../config/upload');
const { buscarPerfil, atualizarBanner } = require('../controllers/professorController');

// IMPORTANTE: a rota fixa /banner precisa vir ANTES da rota dinâmica /:id,
// senão o Express interpretaria "banner" como se fosse um :id.
router.put('/banner', verificarToken, uploadBanner, atualizarBanner);
router.get('/:id', verificarToken, buscarPerfil);

module.exports = router;

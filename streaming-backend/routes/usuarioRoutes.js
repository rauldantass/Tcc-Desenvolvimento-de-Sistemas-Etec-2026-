// ROTAS: USUÁRIO LOGADO (PROFESSOR/ALUNO)

const express = require('express');
const router = express.Router();
const { verificarToken } = require('../middlewares/auth');
const { uploadAvatar } = require('../config/upload');
const usuarioController = require('../controllers/usuarioController');

// uploadAvatar processa o campo "avatar" (arquivo opcional); os demais campos
// (senha_atual, nova_senha) chegam como texto normal dentro do multipart/form-data.
router.put('/configuracoes', verificarToken, uploadAvatar, usuarioController.atualizarConfiguracoes);

module.exports = router;

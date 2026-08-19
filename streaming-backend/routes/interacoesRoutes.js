// ROTAS: INTERAÇÕES (HISTÓRICO E COMENTÁRIOS)

const express = require('express');
const router = express.Router();
const { verificarToken } = require('../middlewares/auth');
const interacoesController = require('../controllers/interacoesController');

// HISTÓRICO DE PROGRESSO
router.post('/historico', verificarToken, interacoesController.salvarHistorico);
router.get('/historico/:id_video', verificarToken, interacoesController.buscarHistorico);

// COMENTÁRIOS
router.post('/comentarios', verificarToken, interacoesController.criarComentario);
router.get('/comentarios/:id_video', verificarToken, interacoesController.listarComentarios);

module.exports = router;

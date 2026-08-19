// ROTAS: VÍDEOS

const express = require('express');
const router = express.Router();
const { verificarToken, isProfessor } = require('../middlewares/auth');
const { uploadVideo } = require('../config/upload');
const videoController = require('../controllers/videoController');

// uploadVideo já é o middleware do multer configurado com os campos:
// video (1 arquivo), thumb (1 arquivo) e pdfs (até 10 arquivos)
router.post('/', verificarToken, isProfessor, uploadVideo, videoController.criarVideo);
router.get('/', verificarToken, videoController.listarVideos);
router.delete('/:id', verificarToken, videoController.excluirVideo);

module.exports = router;


// CONFIGURAÇÃO DE UPLOAD DE ARQUIVOS (MULTER)

/* Centraliza TODOS os uploads da plataforma: vídeo + capa + PDFs de apoio
(tela de Upload), avatar do usuário (Configurações) e banner do
professor (Perfil). Cada tipo de arquivo vai para sua própria subpasta
dentro de /uploads, então fica fácil de organizar e limpar depois. */

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const BASE_UPLOADS = path.join(__dirname, '..', 'uploads');

// GARANTE QUE UMA SUBPASTA DE /uploads EXISTE, CRIANDO SE NECESSÁRIO
function garantirPasta(pasta) {
    const caminho = path.join(BASE_UPLOADS, pasta);
    if (!fs.existsSync(caminho)) fs.mkdirSync(caminho, { recursive: true });
    return caminho;
}

// CRIA TODAS AS SUBPASTAS JÁ NA INICIALIZAÇÃO DO SERVIDOR
const SUBPASTAS = ['videos', 'thumbs', 'pdfs', 'avatares', 'banners'];
SUBPASTAS.forEach(garantirPasta);

// GERA UM DISKSTORAGE QUE DECIDE A PASTA DE DESTINO CONFORME O NOME DO CAMPO
// (fieldname) DO FORMULÁRIO, ex: campo "video" -> pasta "videos".
function criarStorage(mapaCampoParaPasta) {
    return multer.diskStorage({
        destination: (req, file, cb) => {
            const pasta = mapaCampoParaPasta[file.fieldname] || 'outros';
            cb(null, garantirPasta(pasta));
        },
        filename: (req, file, cb) => {
            // Nome único e sem espaços/caracteres especiais, pra evitar problemas de URL
            const nomeSeguro = file.originalname
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove acentos
                .replace(/[^a-zA-Z0-9._-]/g, '_');
            cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${nomeSeguro}`);
        }
    });
}

// FUNÇÃO AUXILIAR: TRANSFORMA O CAMINHO FÍSICO DO ARQUIVO EM URL PÚBLICA
// (o server.js expõe a pasta /uploads como estática)
function urlPublica(req, arquivo) {
    if (!arquivo) return null;
    const pastaRelativa = path.relative(BASE_UPLOADS, arquivo.path).split(path.sep).join('/');
    return `${req.protocol}://${req.get('host')}/uploads/${pastaRelativa}`;
}


// UPLOAD DE VÍDEO: arquivo de vídeo + capa (thumb) + múltiplos PDFs
const uploadVideo = multer({
    storage: criarStorage({ video: 'videos', thumb: 'thumbs', pdfs: 'pdfs' }),
    limits: { fileSize: 500 * 1024 * 1024 }, // até 500MB (vídeos são pesados)
    fileFilter: (req, file, cb) => {
        if (file.fieldname === 'video' && !file.mimetype.startsWith('video/')) {
            return cb(new Error('O arquivo principal precisa ser um vídeo válido.'));
        }
        if (file.fieldname === 'thumb' && !file.mimetype.startsWith('image/')) {
            return cb(new Error('A capa (thumbnail) precisa ser uma imagem.'));
        }
        if (file.fieldname === 'pdfs' && file.mimetype !== 'application/pdf') {
            return cb(new Error('Os materiais de apoio precisam ser arquivos PDF.'));
        }
        cb(null, true);
    }
}).fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumb', maxCount: 1 },
    { name: 'pdfs', maxCount: 10 } // PERMITE 10 PDFs DE APOIO POR VÍDEO
]);


// UPLOAD DE AVATAR (foto de perfil do usuário)
const uploadAvatar = multer({
    storage: criarStorage({ avatar: 'avatares' }),
    limits: { fileSize: 5 * 1024 * 1024 }, // até 5MB
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) return cb(new Error('O avatar precisa ser uma imagem.'));
        cb(null, true);
    }
}).single('avatar');


// UPLOAD DE BANNER (capa do perfil do professor)
const uploadBanner = multer({
    storage: criarStorage({ banner: 'banners' }),
    limits: { fileSize: 10 * 1024 * 1024 }, // até 10MB
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) return cb(new Error('O banner precisa ser uma imagem.'));
        cb(null, true);
    }
}).single('banner');

module.exports = { uploadVideo, uploadAvatar, uploadBanner, urlPublica, BASE_UPLOADS };

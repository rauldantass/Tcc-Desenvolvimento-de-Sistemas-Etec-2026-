// SERVER.JS 

// Este arquivo NÃO tem lógica de negócio. Ele só:
// 1) configura o Express (CORS, JSON, upload de arquivos estáticos)
// 2) conecta cada grupo de rotas ao seu prefixo de URL
// 3) sobe o servidor na porta configurada
//
// Toda a lógica de cada rota está em /controllers, e a definição
// de cada endpoint (URL + middlewares + qual controller chamar) está em /routes.

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { pastaUploads } = require('./config/upload');

const app = express();

// MIDDLEWARES GLOBAIS
app.use(cors());
app.use(express.json());

// EXPOSIÇÃO ESTÁTICA DA PASTA DE UPLOADS (PDFs anexados aos vídeos)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
void pastaUploads; // garante que a pasta uploads/pdfs já foi criada (ver config/upload.js)

// ROTAS
app.use('/api/login', require('./routes/authRoutes'));
app.use('/api/escola', require('./routes/escolaRoutes'));
app.use('/api/videos', require('./routes/videoRoutes'));
app.use('/api/professor', require('./routes/professorRoutes'));
app.use('/api', require('./routes/interacoesRoutes'));       // /api/historico, /api/comentarios
app.use('/api/usuario', require('./routes/usuarioRoutes'));  // /api/usuario/configuracoes
app.use('/api/cursos', require('./routes/cursoRoutes'));
app.use('/api/meu-curso', require('./routes/meuCursoRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

// TRATAMENTO GLOBAL DE ERROS (inclui erros do Multer, ex: arquivo inválido)
// ==========================================
// Precisa ser o ÚLTIMO app.use, com 4 argumentos (err, req, res, next),
// senão o Express não reconhece como error handler.
app.use((err, req, res, next) => {
    if (err) {
        console.error('Erro capturado:', err.message);
        return res.status(400).json({ error: err.message || 'Ocorreu um erro ao processar a requisição.' });
    }
    next();
});

// INICIALIZAÇÃO DO SERVIDOR NA PORTA 3333
const PORT = process.env.PORT || 3333;
app.listen(PORT, () => console.log(`🚀 Servidor rodando na porta ${PORT}`));

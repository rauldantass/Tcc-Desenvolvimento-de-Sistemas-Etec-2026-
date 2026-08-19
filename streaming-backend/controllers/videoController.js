// CONTROLLER: VÍDEOS
/*
 professor faz upload do vídeo (arquivo real,
 não mais link), com capa (thumb) e múltiplos PDFs de apoio, define a
 visibilidade (todas as escolas / minha escola / meus cursos) e o
 curso de destino; aluno/professor/escola listam os vídeos que podem ver.
*/

const db = require('../config/db');
const fs = require('fs');
const path = require('path');
const { urlPublica } = require('../config/upload');

// POST /api/videos
// Upload de um novo vídeo: arquivo de vídeo + capa + múltiplos PDFs (todos via multer/uploadVideo).
const criarVideo = async (req, res) => {
    const { titulo, descricao, curso_destino, visibilidade } = req.body;

    const id_professor = req.user.id;
    const id_escola = req.user.id_escola;
    const autor = req.user.nome || 'Professor';
    const publicoAlvo = curso_destino || 'Todos';
    const visib = visibilidade || 'escola';

    if (!id_escola) return res.status(400).json({ error: "Professor sem escola vinculada." });

    // ARQUIVOS ENVIADOS (req.files, pois usamos upload.fields([...]))
    const arquivoVideo = req.files?.video?.[0];
    const arquivoThumb = req.files?.thumb?.[0];
    const arquivosPdf = req.files?.pdfs || [];

    if (!arquivoVideo) {
        return res.status(400).json({ error: 'É necessário enviar o arquivo de vídeo.' });
    }

    const url_video = urlPublica(req, arquivoVideo);
    const url_thumb = arquivoThumb ? urlPublica(req, arquivoThumb) : null;

    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();

        const [result] = await conexao.query(
            `INSERT INTO videos (titulo, descricao, url_video, thumbnail, autor, id_escola, id_professor, curso_destino, visibilidade) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [titulo, descricao, url_video, url_thumb, autor, id_escola, id_professor, publicoAlvo, visib]
        );
        const id_video = result.insertId;

        // SALVA CADA PDF ENVIADO NA TABELA DE ANEXOS (video_anexos)
        if (arquivosPdf.length > 0) {
            const valores = arquivosPdf.map(arq => [id_video, urlPublica(req, arq), arq.originalname]);
            await conexao.query(
                'INSERT INTO video_anexos (id_video, url, titulo_original) VALUES ?',
                [valores]
            );
        }

        await conexao.commit();
        res.status(201).json({ message: 'Vídeo postado com sucesso!', id: id_video });
    } catch (err) {
        await conexao.rollback();
        console.error('Erro ao postar vídeo:', err);
        res.status(500).json({ error: err.message });
    } finally {
        conexao.release();
    }
};

// GET /api/videos
// Listagem geral. Professor/escola veem tudo da própria escola;
// aluno vê públicos + da própria escola + os do(s) curso(s) em que está matriculado.
const listarVideos = async (req, res) => {
    const { papel, id_escola, id: id_usuario } = req.user;
    try {
        let query;
        let params;

        if (papel === 'professor' || papel === 'escola') {
            query = `
                SELECT v.*, u.nome as autor, u.foto_url as autor_foto, u.nickname as autor_nickname 
                FROM videos v 
                JOIN usuarios u ON v.id_professor = u.id 
                WHERE v.id_escola = ?
                ORDER BY v.criado_em DESC
            `;
            params = [id_escola];
        } else {
            // ALUNO: considera TODOS os cursos em que ele está matriculado (usuario_cursos),
            // além de vídeos 'Todos' (curso_destino genérico) e vídeos públicos de qualquer escola.
            query = `
                SELECT v.*, u.nome as autor, u.foto_url as autor_foto, u.nickname as autor_nickname 
                FROM videos v 
                JOIN usuarios u ON v.id_professor = u.id 
                WHERE (
                    v.visibilidade = 'publico'
                    OR (v.visibilidade = 'escola' AND v.id_escola = ?)
                    OR (
                        v.visibilidade = 'curso' AND v.id_escola = ? AND (
                            v.curso_destino = 'Todos'
                            OR EXISTS (
                                SELECT 1 FROM usuario_cursos uc
                                JOIN cursos c ON c.id = uc.id_curso
                                WHERE uc.id_usuario = ? AND c.nome = v.curso_destino
                            )
                        )
                    )
                )
                ORDER BY v.criado_em DESC
            `;
            params = [id_escola, id_escola, id_usuario];
        }

        const [videos] = await db.query(query, params);

        // ANEXA OS PDFS DE CADA VÍDEO (video_anexos), numa única query extra
        if (videos.length > 0) {
            const ids = videos.map(v => v.id);
            const [anexos] = await db.query(
                'SELECT id_video, url, titulo_original FROM video_anexos WHERE id_video IN (?)',
                [ids]
            );
            const mapaAnexos = {};
            anexos.forEach(a => {
                if (!mapaAnexos[a.id_video]) mapaAnexos[a.id_video] = [];
                mapaAnexos[a.id_video].push({ url: a.url, titulo: a.titulo_original });
            });
            videos.forEach(v => { v.anexos = mapaAnexos[v.id] || []; });
        }

        res.json(videos);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE /api/videos/:id
// Professor só apaga o próprio vídeo; escola apaga qualquer vídeo da sua escola.
// Também remove os arquivos físicos (vídeo, capa e PDFs) do disco.
const excluirVideo = async (req, res) => {
    const id_video = req.params.id;
    const { id: id_solicitante, papel, id_escola } = req.user;

    try {
        let queryBusca = 'SELECT * FROM videos WHERE id = ?';
        let paramsBusca = [id_video];

        if (papel === 'escola') {
            const escola_id_real = id_escola || id_solicitante;
            queryBusca += ' AND id_escola = ?';
            paramsBusca.push(escola_id_real);
        } else if (papel === 'professor') {
            queryBusca += ' AND id_professor = ?';
            paramsBusca.push(id_solicitante);
        } else {
            return res.status(403).json({ error: 'Permissão negada.' });
        }

        const [videosEncontrados] = await db.query(queryBusca, paramsBusca);
        if (videosEncontrados.length === 0) {
            return res.status(404).json({ error: 'Vídeo não encontrado ou permissão negada.' });
        }
        const video = videosEncontrados[0];

        const [anexos] = await db.query('SELECT url FROM video_anexos WHERE id_video = ?', [id_video]);

        await db.query('DELETE FROM videos WHERE id = ?', [id_video]); // video_anexos cai em cascata (FK)

        // REMOVE OS ARQUIVOS FÍSICOS DO DISCO (best-effort, não falha a requisição se der erro)
        removerArquivoLocal(video.url_video);
        removerArquivoLocal(video.thumbnail);
        anexos.forEach(a => removerArquivoLocal(a.url));

        res.json({ message: 'Vídeo excluído com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// FUNÇÃO AUXILIAR: apaga um arquivo físico a partir da URL pública salva no banco
function removerArquivoLocal(urlArquivo) {
    if (!urlArquivo) return;
    try {
        const partes = urlArquivo.split('/uploads/');
        if (partes.length < 2) return;
        const caminhoRelativo = partes[1];
        const caminhoAbsoluto = path.join(__dirname, '..', 'uploads', caminhoRelativo);
        if (fs.existsSync(caminhoAbsoluto)) fs.unlinkSync(caminhoAbsoluto);
    } catch (err) {
        console.error('Não foi possível remover o arquivo físico:', urlArquivo, err.message);
    }
}

module.exports = { criarVideo, listarVideos, excluirVideo };

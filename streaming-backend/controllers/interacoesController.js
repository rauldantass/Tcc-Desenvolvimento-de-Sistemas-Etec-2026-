// CONTROLLER: INTERAÇÕES (HISTÓRICO E COMENTÁRIOS) (HISTORICO AINDA N FUNCIONA N SEI O PQ)
/*
 Tudo que é interação do usuário com um vídeo específico, mas que
 não é o vídeo em si: progresso de exibição e comentários/respostas. 
*/

const db = require('../config/db');

// HISTÓRICO DE PROGRESSO 

// POST /api/historico
// Salva em que segundo o aluno parou de assistir (pra retomar depois).
const salvarHistorico = async (req, res) => {
    const { id_video, tempo_parado } = req.body;
    const id_usuario = req.user.id;
    try {
        await db.query(`
            INSERT INTO historico (id_usuario, id_video, tempo_parado) 
            VALUES (?, ?, ?) 
            ON DUPLICATE KEY UPDATE tempo_parado = ?`,
            [id_usuario, id_video, tempo_parado, tempo_parado]);
        res.json({ message: 'Progresso salvo!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/historico/:id_video
const buscarHistorico = async (req, res) => {
    const id_usuario = req.user.id;
    try {
        const [hist] = await db.query('SELECT tempo_parado FROM historico WHERE id_usuario = ? AND id_video = ?', [id_usuario, req.params.id_video]);
        res.json({ tempo: hist.length ? hist[0].tempo_parado : 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// COMENTÁRIOS 

// POST /api/comentarios
// id_resposta permite montar comentários em thread (resposta a outro comentário).
const criarComentario = async (req, res) => {
    const { id_video, texto, id_resposta } = req.body;
    const id_usuario = req.user.id;
    try {
        await db.query(
            'INSERT INTO comentarios (id_video, id_usuario, texto, id_resposta) VALUES (?, ?, ?, ?)',
            [id_video, id_usuario, texto, id_resposta || null]
        );
        res.json({ message: 'Comentário adicionado!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/comentarios/:id_video
const listarComentarios = async (req, res) => {
    try {
        const [comentarios] = await db.query(`
            SELECT c.*, u.nome, u.papel, u.foto_url, u.nickname
            FROM comentarios c 
            JOIN usuarios u ON c.id_usuario = u.id 
            WHERE c.id_video = ? 
            ORDER BY c.criado_em ASC`,
            [req.params.id_video]);
        res.json(comentarios);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = { salvarHistorico, buscarHistorico, criarComentario, listarComentarios };

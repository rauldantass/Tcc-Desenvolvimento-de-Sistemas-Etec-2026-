// CONTROLLER: ADMINISTRADOR (SISTEMA)

const bcrypt = require('bcryptjs');
const db = require('../config/db');

// --- CRIAÇÃO DE ADMIN (ROTA PÚBLICA PROTEGIDA POR CHAVE NO .env) ---

// POST /api/admin/criar (Ta no Arquivo .txt que deixei na pasta do projeto)
const criarAdmin = async (req, res) => {
    const { nome, email, senha, chave } = req.body;
    if (chave !== process.env.ADMIN_KEY) return res.status(403).json({ error: 'Chave de administração inválida.' });

    try {
        const hash = await bcrypt.hash(senha, 10);
        await db.query('INSERT INTO admins (nome, email, senha) VALUES (?, ?, ?)', [nome, email, hash]);
        res.json({ message: 'Admin criado com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// ESCOLAS 

// GET /api/admin/escolas
const listarEscolas = async (req, res) => {
    try {
        const [escolas] = await db.query('SELECT id, nome, email, criado_em FROM escolas ORDER BY criado_em DESC');
        res.json(escolas);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// POST /api/admin/escolas
const cadastrarEscola = async (req, res) => {
    const { nome, email, senha } = req.body;
    try {
        const hash = await bcrypt.hash(senha, 10);
        await db.query('INSERT INTO escolas (nome, email, senha) VALUES (?, ?, ?)', [nome, email, hash]);
        res.json({ message: 'Escola cadastrada com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE /api/admin/escolas/:id
const excluirEscola = async (req, res) => {
    try {
        await db.query('DELETE FROM escolas WHERE id = ?', [req.params.id]);
        res.json({ message: 'Escola deletada com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// CURSOS 

// GET /api/admin/cursos
const listarCursos = async (req, res) => {
    try {
        const [cursos] = await db.query('SELECT * FROM cursos ORDER BY criado_em DESC');
        res.json(cursos);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// POST /api/admin/cursos
const cadastrarCurso = async (req, res) => {
    const { nome, id_escola } = req.body;
    if (!id_escola) return res.status(400).json({ error: 'Para o admin criar um curso, é preciso informar o id_escola.' });

    try {
        await db.query('INSERT INTO cursos (nome, id_escola) VALUES (?, ?)', [nome, id_escola]);
        res.json({ message: 'Curso cadastrado com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE /api/admin/cursos/:id
const excluirCurso = async (req, res) => {
    try {
        await db.query('DELETE FROM cursos WHERE id = ?', [req.params.id]);
        res.json({ message: 'Curso deletado com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

//  VÍDEOS 

// GET /api/admin/videos
const listarVideos = async (req, res) => {
    try {
        const [videos] = await db.query(`
            SELECT v.*, e.nome as nome_escola, u.nome as nome_professor 
            FROM videos v 
            JOIN escolas e ON v.id_escola = e.id
            JOIN usuarios u ON v.id_professor = u.id
            ORDER BY v.criado_em DESC
        `);
        res.json(videos);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE /api/admin/videos/:id
const excluirVideo = async (req, res) => {
    try {
        await db.query('DELETE FROM videos WHERE id = ?', [req.params.id]);
        res.json({ message: 'Vídeo deletado com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// USUÁRIOS (TODAS AS ESCOLAS) 

// GET /api/admin/usuarios
const listarUsuarios = async (req, res) => {
    try {
        const [usuarios] = await db.query(`
            SELECT u.id, u.nome, u.email, u.papel, u.sala, 
                   u.criado_em, e.nome as nome_escola
            FROM usuarios u
            LEFT JOIN escolas e ON u.id_escola = e.id
            ORDER BY u.criado_em DESC
        `);

        // ANEXA OS CURSOS DE CADA USUÁRIO (via usuario_cursos)
        if (usuarios.length > 0) {
            const ids = usuarios.map(u => u.id);
            const [cursosPorUsuario] = await db.query(
                `SELECT uc.id_usuario, c.nome
                 FROM usuario_cursos uc
                 JOIN cursos c ON c.id = uc.id_curso
                 WHERE uc.id_usuario IN (?)`,
                [ids]
            );
            const mapaCursos = {};
            cursosPorUsuario.forEach(row => {
                if (!mapaCursos[row.id_usuario]) mapaCursos[row.id_usuario] = [];
                mapaCursos[row.id_usuario].push(row.nome);
            });
            usuarios.forEach(u => { u.cursos = mapaCursos[u.id] || []; });
        }

        res.json(usuarios);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE /api/admin/usuarios/:id
const excluirUsuario = async (req, res) => {
    try {
        await db.query('DELETE FROM usuarios WHERE id = ?', [req.params.id]);
        res.json({ message: 'Usuário deletado com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    criarAdmin,
    listarEscolas, cadastrarEscola, excluirEscola,
    listarCursos, cadastrarCurso, excluirCurso,
    listarVideos, excluirVideo,
    listarUsuarios, excluirUsuario
};

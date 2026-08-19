// CONTROLLER: CURSOS (ROTA GERAL)
/* 
Diferente de /api/escola/cursos (exclusiva de quem tem papel "escola"),
esta rota é usada por qualquer usuário logado (ex: professor montando
o formulário de upload, aluno filtrando vídeos por curso).
*/

const db = require('../config/db');

// GET /api/cursos
const listarCursosDaEscola = async (req, res) => {
    const id_escola = req.user.id_escola || req.user.id;
    try {
        const [cursos] = await db.query('SELECT * FROM cursos WHERE id_escola = ? ORDER BY nome ASC', [id_escola]);
        res.json(cursos);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// GET /api/cursos/meus
// Retorna apenas os cursos aos quais o usuário logado (professor) está vinculado,
// usado no select dinâmico de "Apenas para os cursos que leciono" na tela de Upload.
const listarMeusCursos = async (req, res) => {
    const id_usuario = req.user.id;
    try {
        const [cursos] = await db.query(
            `SELECT c.id, c.nome FROM cursos c
             JOIN usuario_cursos uc ON uc.id_curso = c.id
             WHERE uc.id_usuario = ?
             ORDER BY c.nome ASC`,
            [id_usuario]
        );
        res.json(cursos);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = { listarCursosDaEscola, listarMeusCursos };

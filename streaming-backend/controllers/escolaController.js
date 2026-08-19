// CONTROLLER: ESCOLA
/* 
Ações que só a conta tipo "escola" pode fazer: gerenciar os
professores/alunos vinculados a ela e os cursos que ela oferece.
*/

const bcrypt = require('bcryptjs');
const db = require('../config/db');

// USUÁRIOS DA ESCOLA 

// GET /api/escola/usuarios
// Lista os usuários (professores/alunos) da escola logada, já trazendo
// os cursos de cada um (via tabela pivô usuario_cursos), com filtros opcionais.
const listarUsuarios = async (req, res) => {
    const id_escola = req.user.id_escola || req.user.id;
    const { curso, papel } = req.query;

    try {
        let query = `
            SELECT 
                u.id, 
                u.nome, 
                u.email, 
                u.papel, 
                u.sala, 
                u.criado_em 
            FROM usuarios u
            WHERE u.id_escola = ?
        `;
        const params = [id_escola];

        // FILTRO POR CURSO (só aplica se o front enviar um valor válido)
        if (curso && curso.trim() !== '' && curso !== 'Todos') {
            query += ` AND EXISTS (
                SELECT 1 FROM usuario_cursos uc
                JOIN cursos c ON c.id = uc.id_curso
                WHERE uc.id_usuario = u.id AND c.nome = ?
            )`;
            params.push(curso);
        }

        // FILTRO POR PAPEL (professor/aluno)
        if (papel && papel.trim() !== '' && papel !== 'Todos') {
            query += ' AND u.papel = ?';
            params.push(papel);
        }

        query += ' ORDER BY u.nome ASC';

        const [usuarios] = await db.query(query, params);

        // ANEXA OS CURSOS DE CADA USUÁRIO (uma única query pra todos)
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

            usuarios.forEach(u => {
                u.cursos = mapaCursos[u.id] || [];
            });
        }

        res.json(usuarios);
    } catch (err) {
        console.error("Erro na busca de usuários:", err);
        res.status(500).json({ error: err.message });
    }
};

// POST /api/escola/usuarios
// Cadastra um novo professor ou aluno vinculado à escola logada,
// já associando os cursos escolhidos (relação N:N).
const cadastrarUsuario = async (req, res) => {
    const { nome, email, senha, papel, cursos, sala } = req.body;
    const id_escola = req.user.id_escola || req.user.id;

    if (!nome || !email || !senha || !papel) {
        return res.status(400).json({ error: 'Nome, email, senha e papel são obrigatórios.' });
    }
    if (!['professor', 'aluno'].includes(papel)) {
        return res.status(400).json({ error: "Papel inválido. Use 'professor' ou 'aluno'." });
    }

    const conexao = await db.getConnection();
    try {
        await conexao.beginTransaction();

        const hash = await bcrypt.hash(senha, 10);
        const [result] = await conexao.query(
            'INSERT INTO usuarios (nome, email, senha, papel, id_escola, sala) VALUES (?, ?, ?, ?, ?, ?)',
            [nome, email, hash, papel, id_escola, sala || null]
        );
        const id_usuario = result.insertId;

        // VINCULA OS CURSOS SELECIONADOS (garante que pertencem a esta escola)
        if (Array.isArray(cursos) && cursos.length > 0) {
            const [cursosEncontrados] = await conexao.query(
                'SELECT id, nome FROM cursos WHERE id_escola = ? AND nome IN (?)',
                [id_escola, cursos]
            );

            if (cursosEncontrados.length > 0) {
                const valores = cursosEncontrados.map(c => [id_usuario, c.id]);
                await conexao.query(
                    'INSERT INTO usuario_cursos (id_usuario, id_curso) VALUES ?',
                    [valores]
                );
            }
        }

        await conexao.commit();
        res.status(201).json({ message: 'Usuário cadastrado com sucesso!', id: id_usuario });
    } catch (err) {
        await conexao.rollback();
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Já existe um usuário cadastrado com este e-mail.' });
        }
        console.error("Erro ao cadastrar usuário:", err);
        res.status(500).json({ error: err.message });
    } finally {
        conexao.release();
    }
};

// DELETE /api/escola/usuarios/:id
const excluirUsuario = async (req, res) => {
    const id_usuario = req.params.id;
    const id_escola = req.user.id_escola || req.user.id;
    try {
        const [result] = await db.query('DELETE FROM usuarios WHERE id = ? AND id_escola = ?', [id_usuario, id_escola]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado ou não pertence a esta escola.' });
        }
        res.json({ message: 'Usuário excluído com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// CURSOS DA ESCOLA 

// POST /api/escola/cursos
const cadastrarCurso = async (req, res) => {
    const { nome } = req.body;
    const id_escola = req.user.id_escola || req.user.id;
    try {
        await db.query('INSERT INTO cursos (nome, id_escola) VALUES (?, ?)', [nome, id_escola]);
        res.json({ message: 'Curso cadastrado com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DELETE /api/escola/cursos/:id
// Observação: a tabela usuario_cursos referencia o curso por ID (com FK em
// cascata), mas o campo videos.curso_destino guarda só o NOME em texto —
// então vídeos antigos apontando pra um curso excluído mantêm o texto solto.
const excluirCurso = async (req, res) => {
    const id_curso = req.params.id;
    const id_escola = req.user.id_escola || req.user.id;
    try {
        const [result] = await db.query('DELETE FROM cursos WHERE id = ? AND id_escola = ?', [id_curso, id_escola]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Curso não encontrado ou não pertence a esta escola.' });
        }
        res.json({ message: 'Curso excluído com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    listarUsuarios,
    cadastrarUsuario,
    excluirUsuario,
    cadastrarCurso,
    excluirCurso
};

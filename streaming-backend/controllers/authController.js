// CONTROLLER: AUTENTICAÇÃO
/* 
Login único para os 3 tipos de conta do sistema: admin, escola e
usuário (professor/aluno). Cada tipo fica em uma tabela diferente,
então tentamos encontrar o e-mail em ordem até achar uma correspondência. 
*/

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { SECRET } = require('../middlewares/auth');

// POST /api/login
const login = async (req, res) => {
    const { email, senha } = req.body;
    try {
        // 1. VERIFICA ADMINS
        const [admins] = await db.query('SELECT * FROM admins WHERE email = ?', [email]);
        if (admins.length > 0) {
            const admin = admins[0];
            const valid = await bcrypt.compare(senha, admin.senha);
            if (!valid) return res.status(401).json({ error: 'Senha incorreta.' });

            const token = jwt.sign(
                { id: admin.id, nome: admin.nome, papel: 'admin' },
                SECRET,
                { expiresIn: '8h' }
            );
            return res.json({ token, user: { id: admin.id, nome: admin.nome, papel: 'admin' } });
        }

        // 2. VERIFICA ESCOLAS
        const [escolas] = await db.query('SELECT * FROM escolas WHERE email = ?', [email]);
        if (escolas.length > 0) {
            const school = escolas[0];
            const validSenha = await bcrypt.compare(senha, school.senha);
            if (!validSenha) return res.status(401).json({ error: 'Senha incorreta.' });

            const token = jwt.sign(
                { id: school.id, papel: 'escola', id_escola: school.id },
                SECRET,
                { expiresIn: '8h' }
            );
            return res.json({ token, user: { id: school.id, nome: school.nome, papel: 'escola' } });
        }

        // 3. VERIFICA USUÁRIOS (PROFESSORES OU ALUNOS)
        const [usuarios] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (usuarios.length > 0) {
            const user = usuarios[0];
            const valid = await bcrypt.compare(senha, user.senha);
            if (!valid) return res.status(401).json({ error: 'Senha incorreta.' });

            // Busca os cursos do usuário via tabela pivô (relação N:N usuario_cursos)
            const [cursosDoUsuario] = await db.query(
                `SELECT c.nome FROM cursos c
                 JOIN usuario_cursos uc ON uc.id_curso = c.id
                 WHERE uc.id_usuario = ?`,
                [user.id]
            );
            const nomesCursos = cursosDoUsuario.map(c => c.nome);

            const token = jwt.sign(
                {
                    id: user.id,
                    nome: user.nome,
                    papel: user.papel,
                    id_escola: user.id_escola,
                    cursos: nomesCursos
                },
                SECRET,
                { expiresIn: '8h' }
            );
            return res.json({
                token,
                user: {
                    id: user.id,
                    nome: user.nome,
                    papel: user.papel,
                    foto_url: user.foto_url || null,
                    nickname: user.nickname || null,
                    notificacoes: user.notificacoes,
                    cursos: nomesCursos
                }
            });
        }

        res.status(404).json({ error: 'Usuário não encontrado.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = { login };

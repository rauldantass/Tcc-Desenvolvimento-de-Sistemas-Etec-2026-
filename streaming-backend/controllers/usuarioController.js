// CONTROLLER: USUÁRIO LOGADO (PROFESSOR/ALUNO)
/*
 Ações que qualquer usuário autenticado faz sobre a própria conta:
 editar preferências de perfil (senha + avatar) e ver o painel "Meu Curso".
*/

const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { urlPublica } = require('../config/upload');

// CONFIGURAÇÕES DE PERFIL 

// PUT /api/usuario/configuracoes
const atualizarConfiguracoes = async (req, res) => {
    const { senha_atual, nova_senha } = req.body;
    const id = req.user.id;
    const arquivoAvatar = req.file; // preenchido pelo middleware uploadAvatar (multer)

    try {
        // TROCA DE SENHA (só executa se o usuário informou nova_senha)
        if (nova_senha) {
            const [users] = await db.query('SELECT * FROM usuarios WHERE id = ?', [id]);
            if (users.length === 0) return res.status(404).json({ error: 'Usuário não encontrado.' });

            const valid = await bcrypt.compare(senha_atual, users[0].senha);
            if (!valid) return res.status(401).json({ error: 'Senha atual incorreta.' });

            const hash = await bcrypt.hash(nova_senha, 10);
            await db.query('UPDATE usuarios SET senha = ? WHERE id = ?', [hash, id]);
        }

        // ATUALIZA A FOTO DE PERFIL SOMENTE SE UM NOVO ARQUIVO FOI ENVIADO
        let url_foto = null;
        if (arquivoAvatar) {
            url_foto = urlPublica(req, arquivoAvatar);
            await db.query('UPDATE usuarios SET foto_url = ? WHERE id = ?', [url_foto, id]);
        }

        res.json({ message: 'Configurações salvas!', foto_url: url_foto });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// DASHBOARD "MEU CURSO" 

// GET /api/meu-curso
// Retorna uma SEÇÃO POR CURSO em que o aluno está matriculado (fileiras),
// cada uma já filtrada para mostrar SOMENTE os professores vinculados àquele
// curso específico e os vídeos que esses professores postaram para ele.
const meuCurso = async (req, res) => {
    const { id_escola, id: id_usuario } = req.user;
    try {
        // CURSOS EM QUE O ALUNO ESTÁ MATRICULADO
        const [cursosDoAluno] = await db.query(`
            SELECT c.id, c.nome FROM cursos c
            JOIN usuario_cursos uc ON uc.id_curso = c.id
            WHERE uc.id_usuario = ?
            ORDER BY c.nome ASC
        `, [id_usuario]);

        const secoes = [];

        for (const curso of cursosDoAluno) {
            // PROFESSORES VINCULADOS A ESTE CURSO ESPECÍFICO (e não a qualquer curso da escola)
            const [professores] = await db.query(`
                SELECT DISTINCT u.id, u.nome, u.nickname, u.foto_url
                FROM usuarios u
                JOIN usuario_cursos uc ON uc.id_usuario = u.id
                WHERE uc.id_curso = ? AND u.papel = 'professor'
            `, [curso.id]);

            const idsProfessores = professores.map(p => p.id);

            // VÍDEOS DESSES PROFESSORES DESTINADOS A ESTE CURSO (ou a 'Todos')
            let videos = [];
            if (idsProfessores.length > 0) {
                [videos] = await db.query(`
                    SELECT v.*, u.nome as autor, u.foto_url as autor_foto, u.nickname as autor_nickname
                    FROM videos v
                    JOIN usuarios u ON v.id_professor = u.id
                    WHERE v.id_professor IN (?)
                    AND v.id_escola = ?
                    AND (v.curso_destino = ? OR v.curso_destino = 'Todos')
                    AND (v.visibilidade = 'publico' OR v.visibilidade = 'escola' OR v.visibilidade = 'curso')
                    ORDER BY v.criado_em DESC
                `, [idsProfessores, id_escola, curso.nome]);
            }

            secoes.push({ curso: curso.nome, professores, videos });
        }

        res.json({ secoes });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = { atualizarConfiguracoes, meuCurso };

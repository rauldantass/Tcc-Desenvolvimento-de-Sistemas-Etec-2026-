// CONTROLLER: PERFIL DO PROFESSOR
/*
 Página pública (dentro da plataforma) de cada professor, mostrando
 seus dados básicos (incluindo banner de fundo) e todos os vídeos que ele já postou.
*/
const db = require('../config/db');
const { urlPublica } = require('../config/upload');

// GET /api/professor/:id
const buscarPerfil = async (req, res) => {
    try {
        const [professor] = await db.query(
            'SELECT id, nome, nickname, foto_url, banner_url, papel FROM usuarios WHERE id = ? AND papel = ?',
            [req.params.id, 'professor']
        );
        if (professor.length === 0) return res.status(404).json({ error: 'Professor não encontrado.' });

        const [videos] = await db.query(
            'SELECT * FROM videos WHERE id_professor = ? ORDER BY criado_em DESC',
            [req.params.id]
        );

        res.json({ professor: professor[0], videos });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// PUT /api/professor/banner
// Só o próprio professor logado pode trocar seu banner (upload real de imagem).
const atualizarBanner = async (req, res) => {
    const id_professor = req.user.id;
    const arquivoBanner = req.file; // preenchido pelo middleware uploadBanner (multer)

    if (req.user.papel !== 'professor') {
        return res.status(403).json({ error: 'Apenas professores podem alterar o banner de perfil.' });
    }
    if (!arquivoBanner) {
        return res.status(400).json({ error: 'Nenhuma imagem de banner foi enviada.' });
    }

    try {
        const url_banner = urlPublica(req, arquivoBanner);
        await db.query('UPDATE usuarios SET banner_url = ? WHERE id = ?', [url_banner, id_professor]);
        res.json({ message: 'Banner atualizado com sucesso!', banner_url: url_banner });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = { buscarPerfil, atualizarBanner };

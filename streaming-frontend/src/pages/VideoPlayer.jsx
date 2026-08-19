import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import '../styles/VideoPlayer.css';

function VideoPlayer() {
    const { id } = useParams();
    const navigate = useNavigate();

    // ==========================================
    // ESTADOS
    // ==========================================
    const [video, setVideo] = useState(null);
    const [comentarios, setComentarios] = useState([]);
    const [novoComentario, setNovoComentario] = useState('');
    const [carregando, setCarregando] = useState(true);
    const [comentarioRespondendo, setComentarioRespondendo] = useState(null);
    const [textoResposta, setTextoResposta] = useState('');

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');

    // ==========================================
    // CARREGAMENTO DE DADOS (VÍDEO + COMENTÁRIOS)
    // ==========================================
    useEffect(() => {
        if (!token) { navigate('/login'); return; }
        const inicializar = async () => {
            setCarregando(true);
            try {
                await carregarDadosDoVideo();
                await carregarComentarios();
            } catch (err) {
                console.error("Erro na inicialização:", err);
            } finally {
                setCarregando(false);
            }
        };
        inicializar();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, token, navigate]);

    const carregarDadosDoVideo = async () => {
        try {
            const response = await fetch(`http://localhost:3333/api/videos`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const listaVideos = await response.json();
                if (Array.isArray(listaVideos)) {
                    const videoEncontrado = listaVideos.find(v => v.id === parseInt(id));
                    setVideo(videoEncontrado || null);
                }
            }
        } catch (err) {
            console.error('Erro ao carregar dados do vídeo:', err);
        }
    };

    const carregarComentarios = async () => {
        try {
            const response = await fetch(`http://localhost:3333/api/comentarios/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                if (Array.isArray(data)) setComentarios(data);
            }
        } catch (err) {
            console.error('Erro ao carregar comentários:', err);
        }
    };

    // ==========================================
    // POSTAR COMENTÁRIO OU RESPOSTA
    // ==========================================
    const handlePostarComentario = async (e, idResposta = null) => {
        e.preventDefault();
        const texto = idResposta ? textoResposta : novoComentario;
        if (!texto.trim()) return;

        try {
            const response = await fetch('http://localhost:3333/api/comentarios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ id_video: id, texto, id_resposta: idResposta })
            });
            if (response.ok) {
                if (idResposta) { setTextoResposta(''); setComentarioRespondendo(null); }
                else { setNovoComentario(''); }
                carregarComentarios();
            }
        } catch (err) {
            console.error('Erro ao postar comentário:', err);
        }
    };

    // ==========================================
    // AVATAR REUTILIZÁVEL
    // ==========================================
    // O tamanho (largura/altura) é dinâmico via prop, por isso continua inline;
    // o restante do visual (cor, formato circular) vem da classe .avatar-circulo.
    const Avatar = ({ foto_url, tamanho = 36 }) => (
        <div className="avatar-circulo" style={{ width: tamanho, height: tamanho }}>
            {foto_url
                ? <img src={foto_url} alt="avatar" />
                : <span className="avatar-circulo-placeholder" style={{ fontSize: tamanho * 0.55, lineHeight: `${tamanho}px` }}>👤</span>
            }
        </div>
    );

    // ==========================================
    // ORGANIZAÇÃO DOS COMENTÁRIOS EM ÁRVORE (PRINCIPAL + RESPOSTAS)
    // ==========================================
    const listaSegura = Array.isArray(comentarios) ? comentarios : [];
    const comentariosPrincipais = listaSegura.filter(c => c && !c.id_resposta);
    const obterRespostas = (idPai) => listaSegura.filter(c => c && c.id_resposta === idPai);

    // ==========================================
    // ESTADOS DE CARREGAMENTO / ERRO
    // ==========================================
    if (carregando) return <div className="loading-screen">Carregando aula...</div>;
    if (!video) return <div className="loading-screen">Vídeo não encontrado.</div>;

    // FUNÇÃO PARA PUXAR O VIDEO DO YOUTUBE - QUANDO RETIRA ESSA MERDA O FRONT E O VIDEOPLAYER QUEBRA
    const obterUrlEmbed = (url) => {
        if (!url) return '';
        if (url.includes('embed/')) return url;
        let videoId = url.includes('youtu.be/') ? url.split('youtu.be/')[1]?.split('?')[0] : url.split('v=')[1]?.split('&')[0];
        return videoId ? `https://www.youtube.com/embed/${videoId}` : url;
    };

    // ==========================================
    // PARTE VISUAL
    // ==========================================
    return (
        <div className="layout-dark">
            <main className="video-page-content">

                {/* ÁREA DO PLAYER - TA COM O YOUTUBE EMBED PQ QUEBRA SEM*/}
                <div className="player-wrapper">
                    {video.url_video ? (
                        <iframe
                            src={obterUrlEmbed(video.url_video)}
                            title={video.titulo}
                            frameBorder="0"
                            allowFullScreen
                        ></iframe>
                    ) : (
                        <div className="player-placeholder">Sem vídeo cadastrado</div>
                    )}
                </div>


                {/* INFORMAÇÕES DO VÍDEO */}
                <div className="video-header">
                    <h1 className="video-title">{video.titulo}</h1>
                    <div className="video-meta">
                        <div className="author-info">
                            <div
                                onClick={() => navigate(`/professor/${video.id_professor}`)}
                                className="avatar-circulo author-avatar-link"
                                style={{ width: 36, height: 36 }}
                            >
                                {video.autor_foto
                                    ? <img src={video.autor_foto} alt="autor" />
                                    : <span className="avatar-circulo-placeholder" style={{ fontSize: 20, lineHeight: '36px' }}>👤</span>
                                }
                            </div>
                            <span
                                className="author-name author-name-link"
                                onClick={() => navigate(`/professor/${video.id_professor}`)}>
                                {video.autor_nickname || video.autor}
                            </span>
                        </div>
                        <span className="video-date">15/05/2021</span>
                    </div>
                </div>

                {/* DESCRIÇÃO */}
                <div className="description-box">
                    <div className="desc-text">
                        <strong>Descrição:</strong>
                        <p>{video.descricao || 'Sem descrição detalhada para esta aula.'}</p>
                    </div>
                    <div className="desc-attachments">
                        {video.anexos && video.anexos.length > 0 ? (
                            video.anexos.map((anexo, index) => (
                                <a
                                    key={index}
                                    href={anexo.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="attachment-item-link"
                                >
                                    <div className="attachment-item">
                                        <div className="pdf-icon">PDF</div>
                                        <span>{anexo.titulo || `Material ${index + 1}`}</span>
                                    </div>
                                </a>
                            ))
                        ) : (
                            <span className="no-attachments">Nenhum material de apoio</span>
                        )}
                    </div>
                </div>

                {/* COMENTÁRIOS */}
                <div className="comments-section">

                    {/* INPUT NOVO COMENTÁRIO */}
                    <div className="comment-input-area">
                        <Avatar foto_url={user.foto_url} tamanho={36} />
                        <form onSubmit={(e) => handlePostarComentario(e, null)} className="comment-form-full">
                            <input
                                type="text"
                                className="comment-input"
                                placeholder="Adicione um comentário..."
                                value={novoComentario}
                                onChange={(e) => setNovoComentario(e.target.value)}
                            />
                        </form>
                    </div>

                    {/* LISTA DE COMENTÁRIOS */}
                    <div className="comments-list">
                        {comentariosPrincipais.map(comentario => (
                            <div key={comentario.id} className="comment-group">

                                {/* COMENTÁRIO PRINCIPAL */}
                                <div className="comment-item">
                                    <div className="comment-header-row">
                                        <Avatar foto_url={comentario.foto_url} tamanho={36} />
                                        <strong
                                            className={`comment-autor-nome ${comentario.papel === 'professor' ? 'prof-name eh-professor' : 'user-name'}`}
                                            onClick={() => comentario.papel === 'professor' && navigate(`/professor/${comentario.id_usuario}`)}
                                        >
                                            {comentario.nickname || comentario.nome}
                                            {comentario.papel === 'professor' && (
                                                <span className="comment-badge-professor">Professor</span>
                                            )}
                                        </strong>
                                    </div>
                                    <p className="comment-texto-indent">{comentario.texto}</p>
                                    <button
                                        className="btn-reply-action comment-btn-responder"
                                        onClick={() => setComentarioRespondendo(comentarioRespondendo === comentario.id ? null : comentario.id)}
                                    >
                                        {comentarioRespondendo === comentario.id ? 'Cancelar' : 'Responder'}
                                    </button>
                                </div>

                                {/* INPUT DE RESPOSTA */}
                                {comentarioRespondendo === comentario.id && (
                                    <div className="reply-input-wrapper">
                                        <form onSubmit={(e) => handlePostarComentario(e, comentario.id)}>
                                            <input
                                                type="text"
                                                className="comment-input reply-input"
                                                placeholder={`Respondendo a ${comentario.nickname || comentario.nome}...`}
                                                value={textoResposta}
                                                onChange={(e) => setTextoResposta(e.target.value)}
                                                autoFocus
                                            />
                                        </form>
                                    </div>
                                )}

                                {/* RESPOSTAS */}
                                <div className="replies-sub-list">
                                    {obterRespostas(comentario.id).map(resposta => (
                                        <div key={resposta.id} className="comment-item reply-item">
                                            <div className="comment-header-row">
                                                <Avatar foto_url={resposta.foto_url} tamanho={28} />
                                                <strong
                                                    className={`comment-autor-nome ${resposta.papel === 'professor' ? 'prof-name eh-professor' : 'user-name'}`}
                                                    onClick={() => resposta.papel === 'professor' && navigate(`/professor/${resposta.id_usuario}`)}
                                                >
                                                    {resposta.nickname || resposta.nome}
                                                    {resposta.papel === 'professor' && (
                                                        <span className="comment-badge-professor">Professor</span>
                                                    )}
                                                </strong>
                                            </div>
                                            <p className="reply-texto-indent">{resposta.texto}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}

export default VideoPlayer;
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import '../styles/PerfilProfessor.css';

function PerfilProfessor() {
    const { id } = useParams();
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    // Obtém as informações do usuário logado no localStorage
    const usuarioLogado = JSON.parse(localStorage.getItem('user') || '{}');

    // ==========================================
    // ESTADOS
    // ==========================================
    const [professor, setProfessor] = useState(null);
    const [videos, setVideos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [enviandoBanner, setEnviandoBanner] = useState(false);

    const inputBannerRef = useRef(null);

    // Valida se o usuário atual é o próprio professor do perfil ou uma escola
    const ehDonoDoPerfil = Number(usuarioLogado.id) === Number(id);
    const podeGerenciar = ehDonoDoPerfil || usuarioLogado.papel === 'escola';

    // ==========================================
    // CARREGAMENTO DE DADOS
    // ==========================================
    const carregar = async () => {
        try {
            const res = await fetch(`http://localhost:3333/api/professor/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setProfessor(data.professor);
            setVideos(data.videos || []);
        } catch (err) {
            console.error('Erro ao carregar dados do perfil:', err);
        } finally {
            setCarregando(false);
        }
    };

    useEffect(() => {
        carregar();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, token]);

    // ==========================================
    // ALTERAR BANNER DE FUNDO DO PERFIL
    // ==========================================
    const handleSelecionarBanner = async (e) => {
        const arquivo = e.target.files[0];
        if (!arquivo) return;

        const formData = new FormData();
        formData.append('banner', arquivo);

        setEnviandoBanner(true);
        try {
            const res = await fetch('http://localhost:3333/api/professor/banner', {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` }, // sem Content-Type, o navegador monta o multipart
                body: formData
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Erro ao atualizar banner');

            setProfessor(prev => ({ ...prev, banner_url: data.banner_url }));
        } catch (err) {
            alert('Erro: ' + err.message);
        } finally {
            setEnviandoBanner(false);
            e.target.value = '';
        }
    };

    // ==========================================
    // EXCLUIR VÍDEO
    // ==========================================
    const handleExcluirVideo = async (e, videoId) => {
        e.stopPropagation(); // Evita a navegação para /video/:id ao clicar na lixeira

        if (!window.confirm('Tem certeza de que deseja excluir este vídeo?')) return;

        try {
            const res = await fetch(`http://localhost:3333/api/videos/${videoId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.ok) {
                setVideos(prev => prev.filter(v => v.id !== videoId));
            } else {
                const erro = await res.json();
                alert(erro.error || 'Não foi possível excluir o vídeo.');
            }
        } catch (err) {
            console.error('Erro ao excluir vídeo:', err);
            alert('Falha ao se conectar com o servidor.');
        }
    };

    // ==========================================
    // ESTADOS DE CARREGAMENTO / ERRO SE BUGAR E N TIVER O PROFESSOR NO BANCO
    // ==========================================
    if (carregando) return <div className="pp-estado">Carregando...</div>;
    if (!professor) return <div className="pp-estado">Professor não encontrado.</div>;

    // ==========================================
    // RENDERIZAÇÃO
    // ==========================================
    return (
        <div className="pp-container">

            {/* BANNER DE FUNDO */}
            <div className="pp-banner-fundo">
                {professor.banner_url && <img src={professor.banner_url} alt="banner" />}
                {podeGerenciar && (
                    <button
                        className="pp-banner-btn-trocar"
                        onClick={() => inputBannerRef.current.click()}
                        disabled={enviandoBanner}
                    >
                        {enviandoBanner ? 'Enviando...' : 'Alterar banner'}
                    </button>
                )}
                <input
                    type="file"
                    accept="image/*"
                    ref={inputBannerRef}
                    onChange={handleSelecionarBanner}
                    style={{ display: 'none' }}
                />
            </div>

            {/* BANNER DE INFORMAÇÕES (SOBREPOSTO AO BANNER DE FUNDO) */}
            <div className="pp-banner-info-sobreposto">
                <div className="pp-banner">
                    <div className="pp-banner-info">
                        <div className="pp-avatar">
                            {professor.foto_url
                                ? <img src={professor.foto_url} alt="foto" />
                                : <span className="pp-avatar-placeholder">👤</span>
                            }
                        </div>
                        <div>
                            <h1 className="pp-nome">{professor.nickname || professor.nome}</h1>
                            <p className="pp-contagem-videos">{videos.length} vídeo(s) publicado(s)</p>
                        </div>
                    </div>

                    {/* BOTÃO PARA NAVEGAR ATÉ A TELA DE CRIAÇÃO DE VÍDEO */}
                    {podeGerenciar && (
                        <button
                            onClick={() => navigate('/professor')}
                            className="pp-btn-novo-video"
                        >
                            + Novo Vídeo
                        </button>
                    )}
                </div>
            </div>

            {/* VÍDEOS DO PROFESSOR */}
            <h2 className="pp-videos-titulo">Meus Vídeos</h2>
            {videos.length === 0 && <p className="pp-videos-vazio">Nenhum vídeo publicado ainda.</p>}

            <div className="pp-videos-grid">
                {videos.map(video => (
                    <div
                        key={video.id}
                        onClick={() => navigate(`/video/${video.id}`)}
                        className="pp-video-card"
                    >
                        <div className="pp-video-thumb">
                            <img
                                src={video.thumbnail || 'https://placehold.co/260x150/1a1d27/ffffff?text=Sem+Capa'}
                                alt={video.titulo}
                            />
                        </div>

                        <div className={`pp-video-info ${podeGerenciar ? 'com-acao' : ''}`}>
                            <h3 className="pp-video-info-titulo">{video.titulo}</h3>
                            <p className="pp-video-info-curso">{video.curso_destino || 'Todos'}</p>
                        </div>

                        {/* BOTÃO DE EXCLUIR */}
                        {podeGerenciar && (
                            <button
                                onClick={(e) => handleExcluirVideo(e, video.id)}
                                title="Excluir vídeo"
                                className="pp-btn-excluir-video"
                            >
                                🗑️
                            </button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

export default PerfilProfessor;

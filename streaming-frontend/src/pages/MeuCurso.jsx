import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/MeuCurso.css';

function MeuCurso() {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    // ==========================================
    // ESTADOS
    // ==========================================
    // secoes = uma fileira por curso em que o aluno está matriculado,
    // cada uma já vem do backend filtrada para os professores/vídeos daquele curso.
    const [secoes, setSecoes] = useState([]);
    const [carregando, setCarregando] = useState(true);

    // ==========================================
    // CARREGAMENTO DE DADOS
    // ==========================================
    useEffect(() => {
        if (!token) { navigate('/login'); return; }
        const carregar = async () => {
            try {
                const res = await fetch('http://localhost:3333/api/meu-curso', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                setSecoes(data.secoes || []);
            } catch (err) {
                console.error(err);
            } finally {
                setCarregando(false);
            }
        };
        carregar();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const abrirVideo = (id) => navigate(`/video/${id}`);

    // ==========================================
    // ESTADO DE CARREGAMENTO
    // ==========================================
    if (carregando) return <div className="mc-estado">Carregando...</div>;

    // ==========================================
    // PARTE VISUAL
    // ==========================================
    return (
        <div className="mc-container">

            {/* CABEÇALHO */}
            <div className="mc-header">
                <h1 className="mc-header-titulo">📚 Meu Curso</h1>
                <p className="mc-header-subtitulo">
                    {secoes.length > 0
                        ? `Você está matriculado em ${secoes.length} curso(s)`
                        : 'Você ainda não está matriculado em nenhum curso.'}
                </p>
            </div>

            {secoes.length === 0 && (
                <p className="mc-vazio">Assim que sua escola te vincular a um curso, os vídeos aparecerão aqui.</p>
            )}

            {/* UMA FILEIRA POR CURSO */}
            {secoes.map(secao => (
                <section key={secao.curso} className="mc-fileira">

                    {/* CABEÇALHO DA FILEIRA: NOME DO CURSO */}
                    <div className="mc-fileira-header">
                        <h2 className="mc-fileira-titulo">{secao.curso}</h2>
                        <span className="mc-fileira-contagem">({secao.videos.length} vídeo{secao.videos.length !== 1 ? 's' : ''})</span>
                    </div>

                    {/* PROFESSORES VINCULADOS A ESTE CURSO */}
                    {secao.professores.length > 0 && (
                        <div className="mc-professores-lista">
                            {secao.professores.map(prof => (
                                <div
                                    key={prof.id}
                                    className="mc-professor-chip"
                                    onClick={() => navigate(`/professor/${prof.id}`)}
                                >
                                    <div className="mc-professor-chip-avatar">
                                        {prof.foto_url
                                            ? <img src={prof.foto_url} alt="foto" />
                                            : <span className="mc-professor-chip-avatar-placeholder">👤</span>
                                        }
                                    </div>
                                    <span className="mc-professor-chip-nome">{prof.nickname || prof.nome}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* VÍDEOS DESTE CURSO (usa o grid/card padrão da plataforma) */}
                    {secao.videos.length === 0 ? (
                        <p className="mc-fileira-vazia">Nenhum vídeo publicado neste curso ainda.</p>
                    ) : (
                        <div className="video-grid">
                            {secao.videos.map(video => (
                                <div key={video.id} className="video-card" onClick={() => abrirVideo(video.id)}>
                                    <div className="thumbnail-container">
                                        <img
                                            src={video.thumbnail || 'https://placehold.co/300x170/1a1d27/ffffff?text=Sem+Capa'}
                                            alt={video.titulo}
                                        />
                                    </div>
                                    <div className="video-info">
                                        <h3>{video.titulo}</h3>
                                        <p>{video.autor_nickname || video.autor}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            ))}
        </div>
    );
}

export default MeuCurso;

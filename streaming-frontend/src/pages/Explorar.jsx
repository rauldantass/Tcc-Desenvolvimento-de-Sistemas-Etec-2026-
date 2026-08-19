import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Explorar.css';

function Explorar() {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');

    // ==========================================
    // ESTADOS
    // ==========================================
    const [videos, setVideos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');

    // ==========================================
    // CARREGAMENTO DE DADOS
    // ==========================================
    useEffect(() => {
        if (!token) { navigate('/login'); return; }
        const carregar = async () => {
            try {
                const res = await fetch('http://localhost:3333/api/videos', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                setVideos(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error('Erro ao carregar vídeos para Explorar:', err);
            } finally {
                setCarregando(false);
            }
        };
        carregar();
    }, []);

    const abrirVideo = (id) => navigate(`/video/${id}`);

    // ==========================================
    // ORGANIZAÇÃO DOS DADOS EM SEÇÕES
    // ==========================================

    // LANÇAMENTOS: PUXA OS 10 VIDEOS MAIS RECENTES (a API já retorna ordenado por criado_em DESC)
    const lancamentos = useMemo(() => videos.slice(0, 10), [videos]);

    // CATEGORIAS: agrupa por curso_destino (ignorando 'Todos', que não é uma categoria real)
    const categorias = useMemo(() => {
        const nomes = [...new Set(videos.map(v => v.curso_destino).filter(c => c && c !== 'Todos'))];
        return nomes.map(nome => ({
            nome,
            videos: videos.filter(v => v.curso_destino === nome)
        }));
    }, [videos]);

    const nomesCategorias = ['Todos', ...categorias.map(c => c.nome)];

    // GRID ÚNICO QUANDO UMA CATEGORIA ESPECÍFICA ESTÁ SELECIONADA
    const videosDaCategoriaAtiva = categoriaAtiva === 'Todos'
        ? []
        : videos.filter(v => v.curso_destino === categoriaAtiva);

    // ==========================================
    // CARD DE VÍDEO (reutilizei as classes do cardVideo)
    // ==========================================
    const CardVideo = ({ video, mostrarSeloAlta }) => (
        <div className="video-card" onClick={() => abrirVideo(video.id)}>
            <div className="thumbnail-container exp-thumb-wrapper">
                <img
                    src={video.thumbnail || 'https://placehold.co/300x170/1a1d27/ffffff?text=Sem+Capa'}
                    alt={video.titulo}
                />
                {mostrarSeloAlta && <span className="exp-selo-alta">🔥 EM ALTA</span>}
            </div>
            <div className="video-info">
                <h3>{video.titulo}</h3>
                <p>{video.autor_nickname || video.autor}</p>
            </div>
        </div>
    );

    // ==========================================
    // ESTADOS DE CARREGAMENTO
    // ==========================================
    if (carregando) return <div className="exp-container"><p className="exp-vazio">Carregando...</p></div>;

    // ==========================================
    // PARTE VISUAL
    // ==========================================
    return (
        <div className="exp-container">

            {/* CABEÇALHO */}
            <div className="exp-header">
                <h1 className="exp-header-titulo">Explorar</h1>
                <p className="exp-header-subtitulo">Descubra aulas de todos os professores e categorias disponíveis para você</p>
            </div>

            {/* CATEGORIAS */}
            {nomesCategorias.length > 1 && (
                <div className="exp-categorias-lista">
                    {nomesCategorias.map(nome => (
                        <button
                            key={nome}
                            className={`exp-categoria-chip ${categoriaAtiva === nome ? 'ativo' : ''}`}
                            onClick={() => setCategoriaAtiva(nome)}
                        >
                            {nome}
                        </button>
                    ))}
                </div>
            )}

            {videos.length === 0 && (
                <p className="exp-vazio">Nenhum vídeo disponível para explorar no momento.</p>
            )}

            {/* UMA CATEGORIA ESPECÍFICA SELECIONADA -> GRID ÚNICO */}
            {categoriaAtiva !== 'Todos' && (
                <section className="exp-fileira">
                    <div className="exp-fileira-header">
                        <h2 className="exp-fileira-titulo">{categoriaAtiva}</h2>
                        <span className="exp-fileira-contagem">({videosDaCategoriaAtiva.length})</span>
                    </div>
                    <div className="video-grid">
                        {videosDaCategoriaAtiva.map(video => (
                            <CardVideo key={video.id} video={video} />
                        ))}
                    </div>
                </section>
            )}

            {/* TODOS AGRUPADOS ( LANÇAMENTOS / POR CATEGORIA) */}
            {categoriaAtiva === 'Todos' && videos.length > 0 && (
                <>
                    

                    {/* LANÇAMENTOS */}
                    <section className="exp-fileira">
                        <div className="exp-fileira-header">
                            <h2 className="exp-fileira-titulo">Novos Videos</h2>
                            <span className="exp-fileira-contagem">({lancamentos.length})</span>
                        </div>
                        <div className="video-grid">
                            {lancamentos.map(video => (
                                <CardVideo key={`lanc-${video.id}`} video={video} />
                            ))}
                        </div>
                    </section>

                    {/* POR CATEGORIA (UMA FILEIRA PARA CADA CURSO) */}
                    {categorias.map(cat => (
                        <section key={cat.nome} className="exp-fileira">
                            <div className="exp-fileira-header">
                                <span className="exp-fileira-icone">📚</span>
                                <h2 className="exp-fileira-titulo">{cat.nome}</h2>
                                <span className="exp-fileira-contagem">({cat.videos.length})</span>
                            </div>
                            <div className="video-grid">
                                {cat.videos.map(video => (
                                    <CardVideo key={`cat-${video.id}`} video={video} />
                                ))}
                            </div>
                        </section>
                    ))}
                </>
            )}
        </div>
    );
}

export default Explorar;

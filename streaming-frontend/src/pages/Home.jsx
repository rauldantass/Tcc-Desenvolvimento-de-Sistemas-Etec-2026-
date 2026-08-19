import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import '../styles/Home.css';

function Home() {
  const navigate = useNavigate();

  // ==========================================
  // ESTADOS
  // ==========================================
  const [videos, setVideos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const busca = params.get('busca') || '';

  // PEGA O LOGIN DO USUARIO E SEU PAPEL NO SISTEMA
  const user = JSON.parse(localStorage.getItem('user') || '{"nome": "Usuário", "papel": "aluno"}');
  const token = localStorage.getItem('token');

  // ==========================================
  // CARREGAMENTO DE DADOS
  // ==========================================
  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    carregarVideos();
  }, [token, navigate]);

  const carregarVideos = async () => {
    try {
      const response = await fetch('http://localhost:3333/api/videos', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setVideos(data);
      }
    } catch (err) {
      console.error('Erro ao carregar vídeos:', err);
    } finally {
      setCarregando(false);
    }
  };

  // ==========================================
  // EXCLUIR VÍDEO
  // ==========================================
  const handleDelete = async (e, idVideo) => {
    e.stopPropagation();

    const mensagemConfirmacao = user.papel === 'escola'
      ? 'Modo Escola: Tem certeza que deseja excluir esta aula permanentemente?'
      : 'Tem certeza que deseja excluir esta aula?';

    if (!window.confirm(mensagemConfirmacao)) return;

    try {
      const response = await fetch(`http://localhost:3333/api/videos/${idVideo}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        alert('Vídeo excluído com sucesso!');
        setVideos(videos.filter(v => v.id !== idVideo));
      } else {
        const error = await response.json();
        alert('Erro: ' + (error.error || 'Não foi possível excluir o vídeo.'));
      }
    } catch (err) {
      console.error('Erro ao excluir:', err);
      alert('Erro ao conectar com o servidor.');
    }
  };

  const abrirVideo = (id) => {
    navigate(`/video/${id}`);
  };

  // ==========================================
  // FILTRAGEM E SEPARAÇÃO DOS VÍDEOS
  // ==========================================

  // 1. Usa diretamente os vídeos retornados da API
  const todosVideos = videos;

  // 2. Filtro global da busca
  const videosFiltradosPorBusca = todosVideos.filter(v =>
    v.titulo?.toLowerCase().includes(busca.toLowerCase()) ||
    v.autor?.toLowerCase().includes(busca.toLowerCase())
  );

  // 3. Separação por tipo de usuário (quando professor)
  const meusVideos = user.papel === 'professor'
    ? videosFiltradosPorBusca.filter(v => Number(v.id_professor) === Number(user.id))
    : videosFiltradosPorBusca;

  const outrosVideos = user.papel === 'professor'
    ? videosFiltradosPorBusca.filter(v => Number(v.id_professor) !== Number(user.id))
    : videosFiltradosPorBusca;

  // ==========================================
  // ESTADO DE CARREGAMENTO
  // ==========================================
  if (carregando) {
    return <div className="home-container"><p className="home-loading-texto">Carregando vídeos...</p></div>;
  }

  // ==========================================
  // PARTE VISUAL
  // ==========================================
  return (
    <div className="home-container">

      {/* BOTÕES DOS PROFESSORES E DA ESCOLA */}
      <div className="home-top-actions">
        {user.papel === 'professor' && (
          <>
            <button className="btn-geral" onClick={() => navigate(`/professor/${user.id}`)}>
              Acessar Canal
            </button>
            <button className="btn-geral" onClick={() => navigate('/explorar')}>
              Explorar
            </button>
          </>
        )}

        <div className="btn-escolaGroup">
          {user.papel === 'escola' && (
            <>
              <button className="btn-geral" onClick={() => navigate('/gerenciarEscola')}>
                ⚙️ Gerenciar Escola
              </button>
              <button className="btn-geral" onClick={() => navigate('/explorar')}>
                 Explorar
              </button>
            </>
          )}
        </div>
      </div>

      {/* BANNER DE BOAS-VINDAS */}
      {user.papel !== 'escola' && !busca && (
        <section className="welcome-banner">
          <div className="banner-content">
            <h1>Bem-vindo, {user.nome}!</h1>
            <p>Vamos aos estudos hoje? Cada minuto de dedicação te deixa mais perto dos seus objetivos!</p>

            {user.papel === 'aluno' && (
              <div className="banner-buttons">
                <button className="btn-primary" onClick={() => navigate('/meu-curso')}>
                  Acessar seu curso
                </button>
                <button className="btn-secondary" onClick={() => navigate('/explorar')}>Explorar</button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SEÇÃO PRINCIPAL DE VÍDEOS */}
      <section className="video-section">
        {!busca && (
          <h2>
            {user.papel === 'escola' && 'Todos os Vídeos da Plataforma'}
            {user.papel === 'professor' && 'Meus Vídeos Postados'}
            {user.papel === 'aluno' && 'Continue Assistindo'}
          </h2>
        )}

        {busca && (
          <p className="busca-resultado-texto">
            {videosFiltradosPorBusca.length} resultado(s) para <strong className="busca-resultado-termo">"{busca}"</strong>
          </p>
        )}

        {/* LISTA CENTRALIZADO (PESQUISA DE VIDEO) */}
        {busca ? (
          <div className="busca-lista-wrapper">
            <div className="busca-lista">
              {videosFiltradosPorBusca.map(video => (
                <div
                  key={video.id}
                  onClick={() => abrirVideo(video.id)}
                  className="busca-item"
                >
                  {/* THUMBNAIL */}
                  <div className="busca-item-thumb">
                    <img
                      src={video.thumb || video.thumbnail || 'https://placehold.co/280x158/1a1d27/ffffff?text=Sem+Capa'}
                      alt={video.titulo}
                    />
                  </div>

                  {/* INFORMAÇÕES */}
                  <div className="busca-item-info">
                    <h3 className="busca-item-titulo">{video.titulo}</h3>
                    <p className="busca-item-autor">{video.autor || 'Prof. Especialista'}</p>
                    <p className="busca-item-curso">{video.curso_destino || 'Todos os cursos'}</p>

                    {/* BOTÃO DELETAR */}
                    {((user.papel === 'professor' && Number(video.id_professor) === Number(user.id)) || user.papel === 'escola') && (
                      <button
                        className={`btn-excluir busca-item-btn-excluir ${user.papel === 'escola' ? 'variante-escola' : ''}`}
                        onClick={(e) => handleDelete(e, video.id)}
                      >
                        {user.papel === 'escola' ? '🗑️ Remover (Escola)' : 'Excluir Aula'}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {videosFiltradosPorBusca.length === 0 && (
                <p className="busca-vazio">Nenhum vídeo encontrado para "{busca}".</p>
              )}
            </div>
          </div>
        ) : (
          /* GRID NORMAL (TELA SEM BUSCA) */
          <div className="video-grid">
            {meusVideos.map((video) => (
              <div key={video.id} className="video-card" onClick={() => abrirVideo(video.id)}>
                <div className="thumb-container">
                  <img src={video.thumb || video.thumbnail || video.url_imagem || video.capa || 'https://placehold.co/300x170/1a1d27/ffffff?text=Sem+Capa'} alt={video.titulo} />
                  {user.papel === 'aluno' && <div className="progress-bar-red"></div>}
                </div>
                <div className="video-info">
                  <h3>{video.titulo}</h3>
                  <p>{video.aula || `Prof: ${video.autor}`}</p>
                  {((user.papel === 'professor' && Number(video.id_professor) === Number(user.id)) || user.papel === 'escola') && (
                    <button
                      className={`btn-excluir ${user.papel === 'escola' ? 'variante-escola' : ''}`}
                      onClick={(e) => handleDelete(e, video.id)}
                    >
                      {user.papel === 'escola' ? '🗑️ Remover (Escola)' : 'Excluir Aula'}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {meusVideos.length === 0 && (
              <p className="video-grid-vazio">
                {user.papel === 'professor' ? 'Você ainda não publicou nenhuma aula.' : 'Nenhum vídeo disponível.'}
              </p>
            )}
          </div>
        )}
      </section>

      {/* FILEIRAS SECUNDÁRIAS (Apenas quando não houver busca ativa) */}
      {!busca && (
        <>
          {/* CASO ALUNO: FILEIRA DE RECOMENDADOS */}
          {user.papel === 'aluno' && todosVideos.length > 0 && (
            <section className="video-section">
              <h2>Recomendados para Você</h2>
              <div className="video-grid">
                {[...todosVideos].reverse().map((video) => (
                  <div key={`rec-${video.id}`} className="video-card" onClick={() => abrirVideo(video.id)}>
                    <div className="thumb-container">
                      <img src={video.thumb || video.thumbnail || video.url_imagem || video.capa || 'https://placehold.co/300x170/1a1d27/ffffff?text=Sem+Capa'} alt={video.titulo} />
                      <div className="progress-bar-red"></div>
                    </div>
                    <div className="video-info">
                      <h3>{video.titulo}</h3>
                      <p>{video.autor}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* CASO PROFESSOR: FILEIRA DE AULAS DOS OUTROS PROFESSORES */}
          {user.papel === 'professor' && outrosVideos.length > 0 && (
            <section className="video-section">
              <h2>Outras Aulas da Plataforma</h2>
              <div className="video-grid">
                {outrosVideos.map((video) => (
                  <div key={`outros-${video.id}`} className="video-card" onClick={() => abrirVideo(video.id)}>
                    <div className="thumb-container">
                      <img src={video.thumb || video.thumbnail || video.url_imagem || video.capa || 'https://placehold.co/300x170/1a1d27/ffffff?text=Sem+Capa'} alt={video.titulo} />
                    </div>
                    <div className="video-info">
                      <h3>{video.titulo}</h3>
                      <p>{video.autor || 'Prof. Especialista'}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

    </div>
  );
}

export default Home;

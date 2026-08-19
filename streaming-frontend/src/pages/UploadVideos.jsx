import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/UploadVideos.css';

// OPÇÕES DE VISIBILIDADE DO VÍDEO
const OPCOES_VISIBILIDADE = [
  {
    valor: 'publico',
    titulo: 'Todas as Escolas',
    descricao: 'Qualquer aluno logado na plataforma, de qualquer escola, poderá assistir.'
  },
  {
    valor: 'escola',
    titulo: 'Apenas a escola que leciono',
    descricao: 'Somente alunos e professores da sua escola terão acesso a este vídeo.'
  },
  {
    valor: 'curso',
    titulo: 'Apenas para os cursos que leciono',
    descricao: 'Escolha abaixo um curso específico entre os que você já leciona.'
  }
];

function UploadVideo() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // ==========================================
  // ESTADOS: ARQUIVOS
  // ==========================================
  const [arquivoVideo, setArquivoVideo] = useState(null);
  const [arquivoThumb, setArquivoThumb] = useState(null);
  const [previewThumb, setPreviewThumb] = useState(null);
  const [arquivosPdf, setArquivosPdf] = useState([]);

  // ==========================================
  // ESTADOS: DADOS DO FORMULÁRIO
  // ==========================================
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [visibilidade, setVisibilidade] = useState('escola');
  const [cursoDestino, setCursoDestino] = useState('');
  const [meusCursos, setMeusCursos] = useState([]);
  const [enviando, setEnviando] = useState(false);

  const inputVideoRef = useRef(null);
  const inputThumbRef = useRef(null);
  const inputPdfRef = useRef(null);

  // ==========================================
  // CARREGAMENTO DOS CURSOS QUE O PROFESSOR LECIONA
  // (usado no select dinâmico da opção "Apenas para os cursos que leciono")
  // ==========================================
  useEffect(() => {
    const buscarMeusCursos = async () => {
      try {
        const res = await fetch('http://localhost:3333/api/cursos/meus', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setMeusCursos(data);
        if (data.length > 0) setCursoDestino(data[0].nome);
      } catch (err) {
        console.error('Erro ao buscar meus cursos:', err);
      }
    };
    buscarMeusCursos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // ==========================================
  // HANDLERS: SELEÇÃO DE ARQUIVOS
  // ==========================================
  const handleSelecionarVideo = (e) => {
    const arquivo = e.target.files[0];
    if (arquivo) setArquivoVideo(arquivo);
  };

  const handleSelecionarThumb = (e) => {
    const arquivo = e.target.files[0];
    if (arquivo) {
      setArquivoThumb(arquivo);
      setPreviewThumb(URL.createObjectURL(arquivo));
    }
  };

  const handleSelecionarPdfs = (e) => {
    const novos = Array.from(e.target.files);
    setArquivosPdf(prev => [...prev, ...novos]);
    e.target.value = '';
  };

  const removerPdf = (index) => {
    setArquivosPdf(prev => prev.filter((_, i) => i !== index));
  };

  // FORMATA O TAMANHO DO ARQUIVO PARA EXIBIÇÃO (KB/MB)
  const formatarTamanho = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // ==========================================
  // ENVIAR VÍDEO
  // ==========================================
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!arquivoVideo) {
      alert('Selecione o arquivo de vídeo antes de publicar.');
      return;
    }
    if (visibilidade === 'curso' && !cursoDestino) {
      alert('Selecione um curso ou escolha outra opção de visibilidade.');
      return;
    }

    const formData = new FormData();
    formData.append('titulo', titulo);
    formData.append('descricao', descricao);
    formData.append('visibilidade', visibilidade);
    formData.append('curso_destino', visibilidade === 'curso' ? cursoDestino : 'Todos');
    formData.append('video', arquivoVideo);
    if (arquivoThumb) formData.append('thumb', arquivoThumb);
    arquivosPdf.forEach(pdf => formData.append('pdfs', pdf));

    setEnviando(true);
    try {
      const response = await fetch('http://localhost:3333/api/videos', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        alert('Vídeo postado com sucesso!');
        navigate('/');
      } else {
        const error = await response.json();
        alert('Erro: ' + error.error);
      }
    } catch (error) {
      console.error('Erro ao postar vídeo:', error);
      alert('Falha ao conectar com o servidor.');
    } finally {
      setEnviando(false);
    }
  };

  // ==========================================
  // PARTE VISUAL
  // ==========================================
  return (
    <div className="yts-container">

      {/* CABEÇALHO */}
      <div className="yts-header">
        <h1>Fazer upload de vídeo</h1>
        <button className="yts-btn-fechar" onClick={() => navigate('/')} title="Fechar">✕</button>
      </div>

      <form onSubmit={handleUpload}>

        {/* SELEÇÃO DO ARQUIVO DE VÍDEO */}
        {!arquivoVideo ? (
          <div className="yts-dropzone" onClick={() => inputVideoRef.current.click()}>
            <div className="yts-dropzone-icon">🎬</div>
            <p className="yts-dropzone-titulo">Selecione o arquivo de vídeo para enviar</p>
            <p className="yts-dropzone-subtitulo">Sua aula ficará disponível conforme a visibilidade escolhida abaixo</p>
            <button type="button" className="yts-dropzone-btn" onClick={(e) => { e.stopPropagation(); inputVideoRef.current.click(); }}>
              Selecionar Arquivo
            </button>
          </div>
        ) : (
          <div className="yts-video-selecionado">
            <span className="yts-video-selecionado-icone">🎬</span>
            <div className="yts-video-selecionado-info">
              <p className="yts-video-selecionado-nome">{arquivoVideo.name}</p>
              <p className="yts-video-selecionado-tamanho">{formatarTamanho(arquivoVideo.size)}</p>
            </div>
            <button type="button" className="yts-btn-trocar" onClick={() => inputVideoRef.current.click()}>
              Trocar arquivo
            </button>
          </div>
        )}
        <input
          type="file"
          accept="video/*"
          ref={inputVideoRef}
          onChange={handleSelecionarVideo}
          style={{ display: 'none' }}
        />

        {/* CORPO PRINCIPAL: DETALHES (ESQUERDA) + PREVIEW (DIREITA) */}
        <div className="yts-corpo">

          {/* DETALHES DO VÍDEO */}
          <div className="yts-coluna-principal">

            <div className="yts-campo">
              <label>Título</label>
              <input
                className="yts-input"
                placeholder="Dê um título que descreva bem a sua aula"
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                required
              />
            </div>

            <div className="yts-campo">
              <label>Descrição</label>
              <textarea
                className="yts-textarea"
                placeholder="Conte para os alunos do que se trata essa aula"
                value={descricao}
                onChange={e => setDescricao(e.target.value)}
              />
            </div>

            {/* CAPA (THUMBNAIL) */}
            <div className="yts-campo">
              <label>Capa do vídeo (thumbnail)</label>
              <div className="yts-thumb-picker">
                <div className="yts-thumb-preview">
                  {previewThumb ? <img src={previewThumb} alt="capa" /> : 'Sem capa'}
                </div>
                <button type="button" className="yts-thumb-btn" onClick={() => inputThumbRef.current.click()}>
                  {previewThumb ? 'Trocar capa' : 'Enviar imagem'}
                </button>
                <input
                  type="file"
                  accept="image/*"
                  ref={inputThumbRef}
                  onChange={handleSelecionarThumb}
                  style={{ display: 'none' }}
                />
              </div>
            </div>

            {/* MATERIAIS DE APOIO (PDFS) */}
            <div className="yts-campo">
              <label>Materiais de apoio</label>
              <button type="button" className="yts-thumb-btn" onClick={() => inputPdfRef.current.click()}>
                + Adicionar PDF
              </button>
              <input
                type="file"
                accept="application/pdf"
                multiple
                ref={inputPdfRef}
                onChange={handleSelecionarPdfs}
                style={{ display: 'none' }}
              />

              {arquivosPdf.length > 0 && (
                <div className="yts-pdf-lista">
                  {arquivosPdf.map((pdf, index) => (
                    <div key={index} className="yts-pdf-item">
                      <span className="yts-pdf-item-icone">📄</span>
                      <span className="yts-pdf-item-nome">{pdf.name}</span>
                      <button type="button" className="yts-pdf-item-remover" onClick={() => removerPdf(index)}>✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* VISIBILIDADE */}
            <div className="yts-campo">
              <label>Quem pode assistir a este vídeo?</label>
              <div className="yts-visibilidade-grupo">
                {OPCOES_VISIBILIDADE.map(opcao => (
                  <label
                    key={opcao.valor}
                    className={`yts-radio-card ${visibilidade === opcao.valor ? 'selecionado' : ''}`}
                  >
                    <input
                      type="radio"
                      name="visibilidade"
                      value={opcao.valor}
                      checked={visibilidade === opcao.valor}
                      onChange={() => setVisibilidade(opcao.valor)}
                    />
                    <div>
                      <p className="yts-radio-card-titulo">{opcao.titulo}</p>
                      <p className="yts-radio-card-descricao">{opcao.descricao}</p>
                    </div>
                  </label>
                ))}
              </div>

              {/* SELECT DINÂMICO DE CURSO (só aparece quando a visibilidade = 'curso') */}
              {visibilidade === 'curso' && (
                <div className="yts-select-curso-wrapper">
                  {meusCursos.length > 0 ? (
                    <select className="yts-select" value={cursoDestino} onChange={e => setCursoDestino(e.target.value)}>
                      {meusCursos.map(c => (
                        <option key={c.id} value={c.nome}>{c.nome}</option>
                      ))}
                    </select>
                  ) : (
                    <p className="yts-radio-card-descricao">
                      Você ainda não está vinculado a nenhum curso. Peça para a sua escola te vincular em "Gerenciar Escola".
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* COLUNA DE PREVIEW */}
          <div>
            <div className="yts-preview-card">
              <div className="yts-preview-thumb">
                {previewThumb ? <img src={previewThumb} alt="preview" /> : 'Pré-visualização da capa'}
              </div>
              <div className="yts-preview-info">
                <p className="yts-preview-titulo">{titulo || 'Título do vídeo'}</p>
                <p className="yts-preview-autor">{user.nome || 'Professor'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* RODAPÉ: AÇÕES */}
        <div className="yts-rodape">
          <button type="button" className="yts-btn-cancelar" onClick={() => navigate('/')} disabled={enviando}>
            Cancelar
          </button>
          <button type="submit" className="yts-btn-publicar" disabled={enviando}>
            {enviando ? 'Publicando...' : 'Publicar'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default UploadVideo;

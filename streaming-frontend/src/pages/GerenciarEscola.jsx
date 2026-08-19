import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../styles/GerenciarEscola.css';

function GerenciarEscola() {
  const navigate = useNavigate();

  // ==========================================
  // ESTADOS
  // ==========================================
  const [aba, setAba] = useState('cursos');
  const [cursos, setCursos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);

  // ==========================================
  // ESTADO DO MODAL DE CADASTRO DE USUÁRIO
  // ==========================================
  const [modalAberto, setModalAberto] = useState(false);
  const [formUsuario, setFormUsuario] = useState({
    nome: '',
    email: '',
    senha: '',
    papel: 'aluno',
    cursos: [], // Múltiplos cursos
    sala: ''
  });

  // ==========================================
  // ESTADOS DOS FILTROS - USUÁRIOS
  // ==========================================
  const [buscaUsuario, setBuscaUsuario] = useState('');
  const [filtroPapel, setFiltroPapel] = useState('');
  const [filtroCursoUsuario, setFiltroCursoUsuario] = useState('');

  // ==========================================
  // ESTADOS DOS FILTROS - VÍDEOS
  // ==========================================
  const [buscaVideo, setBuscaVideo] = useState('');
  const [filtroCursoVideo, setFiltroCursoVideo] = useState('');

  // FORMULÁRIO DE NOVO CURSO
  const [nomeCurso, setNomeCurso] = useState('');

  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

  // ==========================================
  // FUNÇÃO AUXILIAR PARA EXTRAIR OS NOMES DOS CURSOS DO USUÁRIO
  // ==========================================
  const extrairNomesCursos = useCallback((u) => {
    if (!u) return [];

    // COMO O USUÁRIO PODE TER CURSOS VINDO DE FORMAS DIFERENTES ELE VEM COMO ARRAY
    const arrayCursos = u.cursos || u.Cursos;
    if (Array.isArray(arrayCursos)) {
      return arrayCursos
        .map(c => {
          if (typeof c === 'string') return c;
          if (typeof c === 'object' && c !== null) {
            // Suporta c.nome, c.titulo, c.nome_curso, ou relacionamento aninhado c.curso.nome
            return (
              c.nome ||
              c.titulo ||
              c.nome_curso ||
              c.nomeCurso ||
              c.curso?.nome ||
              c.curso?.titulo ||
              ''
            );
          }
          return '';
        })
        .filter(Boolean);
    }

    // 2. Caso venha como string (ex: '["Curso A", "Curso B"]' ou 'Curso A, Curso B')
    const stringCursos = typeof u.cursos === 'string' ? u.cursos : (typeof u.curso === 'string' ? u.curso : null);
    if (stringCursos && stringCursos.trim() !== '') {
      try {
        const parsed = JSON.parse(stringCursos);
        if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
      } catch (e) {
        return stringCursos.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    // 3. Caso venha como objeto singular (ex: u.curso, u.Curso)
    const objCurso = u.curso || u.Curso;
    if (objCurso && typeof objCurso === 'object') {
      const nome = objCurso.nome || objCurso.titulo || objCurso.nome_curso || objCurso.nomeCurso;
      if (nome) return [nome];
    }

    // 4. Fallbacks para propriedades diretas do usuário
    if (u.curso_nome) return [u.curso_nome];
    if (u.nome_curso) return [u.nome_curso];
    if (u.nomeCurso) return [u.nomeCurso];

    return [];
  }, []);

  // ==========================================
  // CARREGAMENTO DE DADOS (POR ABA)
  // ==========================================
  const carregarDados = useCallback(async () => {
    try {
      if (aba === 'cursos') {
        const res = await fetch('http://localhost:3333/api/cursos', { headers });
        setCursos(await res.json());
      } else if (aba === 'videos') {
        const res = await fetch('http://localhost:3333/api/videos', { headers });
        setVideos(await res.json());
      } else if (aba === 'usuarios') {
        const res = await fetch('http://localhost:3333/api/escola/usuarios', { headers });
        setUsuarios(await res.json());

        // Carrega também os cursos para preencher os checkboxes do Modal e o Filtro Select
        const resCursos = await fetch('http://localhost:3333/api/cursos', { headers });
        setCursos(await resCursos.json());
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
  }, [aba]);

  useEffect(() => {
    if (user.papel !== 'escola') {
      navigate('/');
      return;
    }
    carregarDados();
  }, [aba, navigate, carregarDados, user.papel]);

  // ==========================================
  // CURSOS
  // ==========================================
  const cadastrarCurso = async (e) => {
    e.preventDefault();
    await fetch('http://localhost:3333/api/escola/cursos', {
      method: 'POST', headers,
      body: JSON.stringify({ nome: nomeCurso })
    });
    setNomeCurso('');
    carregarDados();
  };

  // ==========================================
  // MODAL DE CADASTRO DE USUÁRIO
  // ==========================================

  // HANDLER PARA SELECIONAR / DESSELECIONAR CURSOS (CAIXINHAS DE SELECIONAR)
  const handleCheckboxCurso = (nomeCurso) => {
    setFormUsuario(prev => {
      const jaSelecionado = prev.cursos.includes(nomeCurso);
      if (jaSelecionado) {
        return { ...prev, cursos: prev.cursos.filter(c => c !== nomeCurso) };
      } else {
        return { ...prev, cursos: [...prev.cursos, nomeCurso] };
      }
    });
  };

  // HANDLER PARA CADASTRAR USUÁRIO VIA MODAL
  const handleCadastrarUsuario = async (e) => {
    e.preventDefault();

    if (formUsuario.cursos.length === 0) {
      alert('Selecione pelo menos um curso.');
      return;
    }

    try {
      await axios.post('http://localhost:3333/api/escola/usuarios', formUsuario, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Usuário cadastrado com sucesso!');
      setFormUsuario({ nome: '', email: '', senha: '', papel: 'aluno', cursos: [], sala: '' });
      setModalAberto(false);
      carregarDados(); // Recarrega a lista de usuários atualizada
    } catch (err) {
      alert('Erro ao cadastrar: ' + (err.response?.data?.error || err.message));
    }
  };

  // ==========================================
  // AÇÃO DE EXCLUSÃO (USUÁRIOS / VÍDEOS / CURSOS)
  // ==========================================
  const deletar = async (tipo, id) => {
    if (!window.confirm('Tem certeza?')) return;

    let url = '';
    if (tipo === 'usuarios') url = `http://localhost:3333/api/escola/usuarios/${id}`;
    if (tipo === 'videos') url = `http://localhost:3333/api/videos/${id}`;
    if (tipo === 'cursos') url = `http://localhost:3333/api/escola/cursos/${id}`;

    await fetch(url, { method: 'DELETE', headers });
    carregarDados();
  };

  // ==========================================
  // FILTRAGEM DE USUÁRIOS
  // ==========================================
  const usuariosFiltrados = usuarios.filter(u => {
    const atendeNomeOuEmail = (u.nome || '').toLowerCase().includes(buscaUsuario.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(buscaUsuario.toLowerCase());

    const atendePapel = filtroPapel === '' || u.papel === filtroPapel;

    const listaCursos = extrairNomesCursos(u);
    const atendeCurso = filtroCursoUsuario === '' || listaCursos.includes(filtroCursoUsuario);

    return atendeNomeOuEmail && atendePapel && atendeCurso;
  });

  const listaPapeis = [...new Set(usuarios.map(u => u.papel).filter(Boolean))];

  // ==========================================
  // FILTRAGEM DE VÍDEOS
  // ==========================================
  const videosFiltrados = videos.filter(v => {
    const atendeTituloOuProf = (v.titulo || '').toLowerCase().includes(buscaVideo.toLowerCase()) ||
      (v.nome_professor || '').toLowerCase().includes(buscaVideo.toLowerCase());
    const atendeCurso = filtroCursoVideo === '' || v.curso_destino === filtroCursoVideo || v.curso === filtroCursoVideo;

    return atendeTituloOuProf && atendeCurso;
  });

  const listaCursosVideos = [...new Set(videos.map(v => v.curso_destino || v.curso).filter(Boolean))];

  // ==========================================
  // PARTE VISUAL
  // ==========================================
  return (
    <div className="ge-container">

      {/* CABEÇALHO */}
      <div className="ge-header-row">
        <h1>Gerenciar Escola</h1>
        <div className="ge-header-actions">
          <button className="ge-btn" onClick={() => navigate('/')}>Voltar para a Home</button>
        </div>
      </div>

      {/* ABAS */}
      <div className="ge-abas">
        {['cursos', 'usuarios', 'videos'].map(a => (
          <button key={a} className={aba === a ? 'ge-btn-ativo' : 'ge-btn'} onClick={() => setAba(a)}>
            {a.charAt(0).toUpperCase() + a.slice(1)}
          </button>
        ))}
      </div>

      {/* ABA CURSOS */}
      {aba === 'cursos' && (
        <div>
          <form onSubmit={cadastrarCurso} className="ge-form-curso">
            <input className="ge-input" placeholder="Nome do curso" value={nomeCurso} onChange={e => setNomeCurso(e.target.value)} required />
            <button type="submit" className="ge-btn-ativo">Cadastrar Curso</button>
          </form>
          <table className="ge-tabela">
            <thead><tr><th className="ge-th">Nome</th><th className="ge-th">Ação</th></tr></thead>
            <tbody>
              {cursos.map(c => (
                <tr key={c.id}>
                  <td className="ge-td">{c.nome}</td>
                  <td className="ge-td"><button className="ge-btn-del" onClick={() => deletar('cursos', c.id)}>Deletar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA USUARIOS */}
      {aba === 'usuarios' && (
        <div>
          <div className="ge-area-filtros-usuarios">
            <div className="ge-area-filtros ge-area-filtros-inline">
              <input
                className="ge-input ge-input-busca"
                placeholder="Pesquisar por Nome ou E-mail..."
                value={buscaUsuario}
                onChange={e => setBuscaUsuario(e.target.value)}
              />

              <select className="ge-select" value={filtroPapel} onChange={e => setFiltroPapel(e.target.value)}>
                <option value="">Todos os Papéis</option>
                {listaPapeis.map(p => (
                  <option key={p} value={p} className="ge-select">{p}</option>
                ))}
              </select>

              <select className="ge-select" value={filtroCursoUsuario} onChange={e => setFiltroCursoUsuario(e.target.value)}>
                <option value="">Todos os Cursos</option>
                {cursos.map(c => (
                  <option key={c.id || c.nome} value={c.nome}>{c.nome}</option>
                ))}
              </select>
            </div>

            <button className="ge-btn-criar" onClick={() => setModalAberto(true)}>
              + Cadastrar Usuário
            </button>
          </div>

          <table className="ge-tabela">
            <thead>
              <tr>
                <th className="ge-th">Nome</th>
                <th className="ge-th">Email</th>
                <th className="ge-th">Tipo de Usuário</th>
                <th className="ge-th">Curso(s)</th>
                <th className="ge-th">Ação</th>
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.map(u => {
                const cursosDoUsuario = extrairNomesCursos(u);
                return (
                  <tr key={u.id}>
                    <td className="ge-td">{u.nome}</td>
                    <td className="ge-td">{u.email}</td>
                    <td className="ge-td"><span className="ge-td-capitalize">{u.papel}</span></td>
                    <td className="ge-td">
                      {cursosDoUsuario.length > 0 ? cursosDoUsuario.join(', ') : '-'}
                    </td>
                    <td className="ge-td">
                      <button className="ge-btn-del" onClick={() => deletar('usuarios', u.id)}>Deletar</button>
                    </td>
                  </tr>
                );
              })}
              {usuariosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="5" className="ge-td ge-td-vazio">
                    Nenhum usuário encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA VIDEOS */}
      {aba === 'videos' && (
        <div>
          <div className="ge-area-filtros">
            <input
              className="ge-input ge-input-busca"
              placeholder="Pesquisar por Título ou Professor..."
              value={buscaVideo}
              onChange={e => setBuscaVideo(e.target.value)}
            />

            <select className="ge-select" value={filtroCursoVideo} onChange={e => setFiltroCursoVideo(e.target.value)}>
              <option value="">Todos os Cursos</option>
              {listaCursosVideos.map(cur => (
                <option key={cur} value={cur}>{cur}</option>
              ))}
            </select>
          </div>

          <table className="ge-tabela">
            <thead>
              <tr>
                <th className="ge-th">Título</th>
                <th className="ge-th">Professor</th>
                <th className="ge-th">Ação</th>
              </tr>
            </thead>
            <tbody>
              {videosFiltrados.map(v => (
                <tr key={v.id}>
                  <td className="ge-td">{v.titulo}</td>
                  <td className="ge-td">{v.autor || v.nome_professor || '-'}</td>
                  <td className="ge-td"><button className="ge-btn-del" onClick={() => deletar('videos', v.id)}>Deletar</button></td>
                </tr>
              ))}
              {videosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="3" className="ge-td ge-td-vazio">
                    Nenhum vídeo encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* CADASTRO DE USUÁRIO */}
      {modalAberto && (
        <div className="ge-modal-overlay">
          <div className="ge-modal-content">
            <h2 className="ge-modal-titulo">Cadastrar Novo Usuário</h2>
            <form onSubmit={handleCadastrarUsuario} className="ge-modal-form">

              <select
                value={formUsuario.papel}
                onChange={e => setFormUsuario({ ...formUsuario, papel: e.target.value })}
                className="ge-modal-input"
              >
                <option value="aluno">Aluno</option>
                <option value="professor">Professor</option>
              </select>

              <input
                type="text"
                placeholder="Nome Completo"
                required
                value={formUsuario.nome}
                onChange={e => setFormUsuario({ ...formUsuario, nome: e.target.value })}
                className="ge-modal-input"
              />

              <input
                type="email"
                placeholder="E-mail"
                required
                value={formUsuario.email}
                onChange={e => setFormUsuario({ ...formUsuario, email: e.target.value })}
                className="ge-modal-input"
              />

              <input
                type="password"
                placeholder="Senha Temporária"
                required
                value={formUsuario.senha}
                onChange={e => setFormUsuario({ ...formUsuario, senha: e.target.value })}
                className="ge-modal-input"
              />

              {/* SELEÇÃO DE MÚLTIPLOS CURSOS */}
              <label className="ge-modal-label">
                Selecione os Cursos:
              </label>
              <div className="ge-box-cursos">
                {cursos.length > 0 ? (
                  cursos.map(c => (
                    <label key={c.id || c.nome} className="ge-box-cursos-item">
                      <input
                        type="checkbox"
                        checked={formUsuario.cursos.includes(c.nome)}
                        onChange={() => handleCheckboxCurso(c.nome)}
                      />
                      <span>{c.nome}</span>
                    </label>
                  ))
                ) : (
                  <span className="ge-box-cursos-vazio">Nenhum curso cadastrado na escola.</span>
                )}
              </div>

              {/* CAMPO DE SALA APENAS SE FOR ALUNO (N SEI SE VOU DEIXAR ISSO AQUI) */}
              {formUsuario.papel === 'aluno' && (
                <input
                  type="text"
                  placeholder="Modulo/Sala"
                  value={formUsuario.sala}
                  onChange={e => setFormUsuario({ ...formUsuario, sala: e.target.value })}
                  className="ge-modal-input"
                />
              )}

              <div className="ge-modal-acoes">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="ge-btn ge-btn-cancelar"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="ge-btn-criar ge-btn-cadastrar"
                >
                  Cadastrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default GerenciarEscola;

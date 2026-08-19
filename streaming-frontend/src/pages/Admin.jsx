import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Admin.css';

function Admin() {
  const navigate = useNavigate();

  // ==========================================
  // ESTADOS GERAIS (ABA ATIVA E DADOS CARREGADOS)
  // ==========================================
  const [aba, setAba] = useState('escolas');
  const [escolas, setEscolas] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);

  // ==========================================
  // ESTADOS DOS FILTROS - USUÁRIOS
  // ==========================================
  const [buscaUsuario, setBuscaUsuario] = useState('');
  const [filtroPapel, setFiltroPapel] = useState('');
  const [filtroEscolaUsuario, setFiltroEscolaUsuario] = useState('');
  const [filtroCursoUsuario, setFiltroCursoUsuario] = useState('');

  // ==========================================
  // ESTADOS DOS FILTROS - VÍDEOS
  // ==========================================
  const [buscaVideo, setBuscaVideo] = useState('');
  const [filtroEscolaVideo, setFiltroEscolaVideo] = useState('');
  const [filtroCursoVideo, setFiltroCursoVideo] = useState('');

  // FORMULÁRIOS
  const [nomeEscola, setNomeEscola] = useState('');
  const [emailEscola, setEmailEscola] = useState('');
  const [senhaEscola, setSenhaEscola] = useState('');
  const [nomeCurso, setNomeCurso] = useState('');

  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

  // ==========================================
  // CARREGAMENTO DE DADOS (POR ABA)
  // ==========================================
  const carregarDados = async () => {
    if (aba === 'escolas') {
      const res = await fetch('http://localhost:3333/api/admin/escolas', { headers });
      setEscolas(await res.json());
    } else if (aba === 'cursos') {
      const res = await fetch('http://localhost:3333/api/admin/cursos', { headers });
      setCursos(await res.json());
    } else if (aba === 'videos') {
      const res = await fetch('http://localhost:3333/api/admin/videos', { headers });
      setVideos(await res.json());
    } else if (aba === 'usuarios') {
      const res = await fetch('http://localhost:3333/api/admin/usuarios', { headers });
      setUsuarios(await res.json());
    }
  };

  useEffect(() => {
    if (user.papel !== 'admin') { navigate('/'); return; }
    carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aba]);

  // ==========================================
  // CADASTRO DE ESCOLA / CURSO
  // ==========================================
  const cadastrarEscola = async (e) => {
    e.preventDefault();
    await fetch('http://localhost:3333/api/admin/escolas', {
      method: 'POST', headers,
      body: JSON.stringify({ nome: nomeEscola, email: emailEscola, senha: senhaEscola })
    });
    setNomeEscola(''); setEmailEscola(''); setSenhaEscola('');
    carregarDados();
  };

  const cadastrarCurso = async (e) => {
    e.preventDefault();
    await fetch('http://localhost:3333/api/admin/cursos', {
      method: 'POST', headers,
      body: JSON.stringify({ nome: nomeCurso })
    });
    setNomeCurso('');
    carregarDados();
  };

  // ==========================================
  // AÇÃO DE EXCLUSÃO
  // ==========================================
  const deletar = async (tipo, id) => {
    if (!window.confirm('Tem certeza?')) return;
    await fetch(`http://localhost:3333/api/admin/${tipo}/${id}`, { method: 'DELETE', headers });
    carregarDados();
  };

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  // ==========================================
  // FILTRAGEM DE USUÁRIOS
  // ==========================================
  const usuariosFiltrados = usuarios.filter(u => {
    const atendeNomeOuEmail = (u.nome || '').toLowerCase().includes(buscaUsuario.toLowerCase()) ||
                              (u.email || '').toLowerCase().includes(buscaUsuario.toLowerCase());
    const atendePapel = filtroPapel === '' || u.papel === filtroPapel;
    const atendeEscola = filtroEscolaUsuario === '' || u.nome_escola === filtroEscolaUsuario;
    // ISSO AQUI FAZ O ALUNO FICAR EM VARIOS CURSOS
    const atendeCurso = filtroCursoUsuario === '' ||
      (Array.isArray(u.cursos) && u.cursos.includes(filtroCursoUsuario));

    return atendeNomeOuEmail && atendePapel && atendeEscola && atendeCurso;
  });

  // LISTA DE ESCOLAS, CURSOS E PAPEIS PARA PREENCHER OS <select> DE USUÁRIOS
  const listaPapeis = [...new Set(usuarios.map(u => u.papel).filter(Boolean))];
  const listaEscolasUsuarios = [...new Set(usuarios.map(u => u.nome_escola).filter(Boolean))];
  const listaCursosUsuarios = [...new Set(usuarios.flatMap(u => Array.isArray(u.cursos) ? u.cursos : []))];

  // ==========================================
  // FILTRAGEM DE VÍDEOS
  // ==========================================
  const videosFiltrados = videos.filter(v => {
    const atendeTituloOuProf = (v.titulo || '').toLowerCase().includes(buscaVideo.toLowerCase()) ||
                              (v.nome_professor || '').toLowerCase().includes(buscaVideo.toLowerCase());
    const atendeEscola = filtroEscolaVideo === '' || v.nome_escola === filtroEscolaVideo;
    const atendeCurso = filtroCursoVideo === '' || v.curso_destino === filtroCursoVideo || v.curso === filtroCursoVideo;

    return atendeTituloOuProf && atendeEscola && atendeCurso;
  });

  // LISTA DE ESCOLAS, CURSOS E PAPEIS PARA PREENCHER OS <select> DE VIDEOS
  const listaEscolasVideos = [...new Set(videos.map(v => v.nome_escola).filter(Boolean))];

  // ==========================================
  // PARTE VISUAL
  // ==========================================
  return (
    <div className="adm-container">

      {/* CABEÇALHO */}
      <div className="adm-header-row">
        <h1>Painel de Administrador</h1>
        <button className="adm-btn" onClick={logout}>Sair</button>
      </div>

      {/* ABAS */}
      <div className="adm-abas">
        {['escolas', 'usuarios', 'videos'].map(a => (
          <button key={a} className={aba === a ? 'adm-btn-ativo' : 'adm-btn'} onClick={() => setAba(a)}>
            {a.charAt(0).toUpperCase() + a.slice(1)}
          </button>
        ))}
      </div>

      {/* ABA ESCOLAS */}
      {aba === 'escolas' && (
        <div>
          <form onSubmit={cadastrarEscola} className="adm-form-cadastro">
            <input className="adm-input" placeholder="Nome da escola" value={nomeEscola} onChange={e => setNomeEscola(e.target.value)} required />
            <input className="adm-input" placeholder="Email" value={emailEscola} onChange={e => setEmailEscola(e.target.value)} required />
            <input className="adm-input" placeholder="Senha" type="password" value={senhaEscola} onChange={e => setSenhaEscola(e.target.value)} required />
            <button type="submit" className="adm-btn-ativo">Cadastrar Escola</button>
          </form>
          <table className="adm-tabela">
            <thead><tr><th className="adm-th">Nome</th><th className="adm-th">Email</th><th className="adm-th">Ação</th></tr></thead>
            <tbody>
              {escolas.map(e => (
                <tr key={e.id}>
                  <td className="adm-td">{e.nome}</td>
                  <td className="adm-td">{e.email}</td>
                  <td className="adm-td"><button className="adm-btn-del" onClick={() => deletar('escolas', e.id)}>Deletar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ABA USUARIOS */}
      {aba === 'usuarios' && (
        <div>
          {/* BARRA DE FILTROS PARA USUÁRIOS */}
          <div className="adm-area-filtros">
            <input
              className="adm-input adm-input-busca"
              placeholder="Pesquisar por Nome ou E-mail..."
              value={buscaUsuario}
              onChange={e => setBuscaUsuario(e.target.value)}
            />

            <select
              className="adm-select"
              value={filtroPapel}
              onChange={e => setFiltroPapel(e.target.value)}
            >
              <option value="">Todos os Papéis</option>
              {listaPapeis.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            <select
              className="adm-select"
              value={filtroEscolaUsuario}
              onChange={e => setFiltroEscolaUsuario(e.target.value)}
            >
              <option value="">Todas as Escolas</option>
              {listaEscolasUsuarios.map(esc => (
                <option key={esc} value={esc}>{esc}</option>
              ))}
            </select>

            <select
              className="adm-select"
              value={filtroCursoUsuario}
              onChange={e => setFiltroCursoUsuario(e.target.value)}
            >
              <option value="">Todos os Cursos</option>
              {listaCursosUsuarios.map(cur => (
                <option key={cur} value={cur}>{cur}</option>
              ))}
            </select>
          </div>

          <table className="adm-tabela">
            <thead>
              <tr>
                <th className="adm-th">Nome</th>
                <th className="adm-th">Email</th>
                <th className="adm-th">Papel</th>
                <th className="adm-th">Escola</th>
                <th className="adm-th">Curso</th>
                <th className="adm-th">Ação</th>
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.map(u => (
                <tr key={u.id}>
                  <td className="adm-td">{u.nome}</td>
                  <td className="adm-td">{u.email}</td>
                  <td className="adm-td"><span className="adm-td-capitalize">{u.papel}</span></td>
                  <td className="adm-td">{u.nome_escola || '-'}</td>
                  <td className="adm-td">{Array.isArray(u.cursos) && u.cursos.length > 0 ? u.cursos.join(', ') : '-'}</td>
                  <td className="adm-td">
                    <button className="adm-btn-del" onClick={() => deletar('usuarios', u.id)}>
                      Deletar
                    </button>
                  </td>
                </tr>
              ))}
              {usuariosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="6" className="adm-td adm-td-vazio">
                    Nenhum usuário encontrado com os filtros selecionados.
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
          {/* BARRA DE FILTROS PARA VÍDEOS */}
          <div className="adm-area-filtros">
            <input
              className="adm-input adm-input-busca"
              placeholder="Pesquisar por Título ou Professor..."
              value={buscaVideo}
              onChange={e => setBuscaVideo(e.target.value)}
            />

            <select
              className="adm-select"
              value={filtroEscolaVideo}
              onChange={e => setFiltroEscolaVideo(e.target.value)}
            >
              <option value="">Todas as Escolas</option>
              {listaEscolasVideos.map(esc => (
                <option key={esc} value={esc}>{esc}</option>
              ))}
            </select>
          </div>

          <table className="adm-tabela">
            <thead>
              <tr>
                <th className="adm-th">Título</th>
                <th className="adm-th">Escola</th>
                <th className="adm-th">Professor</th>
                <th className="adm-th">Ação</th>
              </tr>
            </thead>
            <tbody>
              {videosFiltrados.map(v => (
                <tr key={v.id}>
                  <td className="adm-td">{v.titulo}</td>
                  <td className="adm-td">{v.nome_escola || '-'}</td>
                  <td className="adm-td">{v.nome_professor || '-'}</td>
                  <td className="adm-td"><button className="adm-btn-del" onClick={() => deletar('videos', v.id)}>Deletar</button></td>
                </tr>
              ))}
              {videosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="4" className="adm-td adm-td-vazio">
                    Nenhum vídeo encontrado com os filtros selecionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Admin;

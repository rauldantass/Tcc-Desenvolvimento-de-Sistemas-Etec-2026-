import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './Header.css';
import logo from '../assets/Banner.png';

function Header() {
  const navigate = useNavigate();

  // ==========================================
  // ESTADOS
  // ==========================================
  const [menuAberto, setMenuAberto] = useState(false);
  const [termoBusca, setTermoBusca] = useState('');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));

  // ATUALIZA O ÍCONE QUANDO O USUÁRIO MUDA
  useEffect(() => {
    const atualizar = () => setUser(JSON.parse(localStorage.getItem('user') || '{}'));
    window.addEventListener('storage', atualizar);
    return () => window.removeEventListener('storage', atualizar);
  }, []);

  // ==========================================
  // AÇÕES
  // ==========================================
  const toggleMenu = () => setMenuAberto(!menuAberto);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleBusca = (e) => {
    if (e.key === 'Enter' && termoBusca.trim()) {
      navigate(`/?busca=${termoBusca}`);
    }
  };

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================
  return (
    <header className="main-header">

      {/* HEADER ESQUERDO: LOGO */}
      <div className="header-left">
        <Link to="/">
          <img src={logo} alt="Intelectus Logo" className="header-logo" />
        </Link>
      </div>

      {/* BARRA DE BUSCA (CENTRO) */}
      <div className="search-bar">
        <input
          type="text"
          placeholder="Pesquisar"
          value={termoBusca}
          onChange={(e) => setTermoBusca(e.target.value)}
          onKeyDown={handleBusca}
        />
        <button className="search-btn" onClick={() => navigate(`/?busca=${termoBusca}`)}>
          🔍
        </button>
      </div>

      {/* HEADER DIREITO: PERFIL DO USUÁRIO */}
      <div className="header-right">
        <div className="profile-container">
          <button
            className="user-profile-icon"
            onClick={toggleMenu}
          >
            {user.foto_url
              ? <img src={user.foto_url} alt="perfil" />
              : <span className="user-profile-icon-placeholder">👤</span>
            }
          </button>

          {/* MENU SUSPENSO (DROPDOWN) DO PERFIL */}
          {menuAberto && (
            <div className="profile-dropdown">
              <button className="dropdown-item" onClick={() => { navigate('/configuracoes'); setMenuAberto(false); }}>
                ⚙️ Configurações
              </button>
              <button className="dropdown-item logout-btn" onClick={handleLogout}>
                🚪 Sair do perfil
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;

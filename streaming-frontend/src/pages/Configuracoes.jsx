import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import '../styles/Configuracoes.css';

function Configuracoes() {
  const navigate = useNavigate();
  const { tema, setTema } = useTheme();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // ==========================================
  // ESTADOS
  // ==========================================
  const [aba, setAba] = useState('perfil');
  const [arquivoAvatar, setArquivoAvatar] = useState(null);
  const [previewAvatar, setPreviewAvatar] = useState(user.foto_url || '');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvando, setSalvando] = useState(false);

  const inputAvatarRef = useRef(null);

  // ==========================================
  // HANDLER PARA SELECIONAR AVATAR
  // ==========================================
  const handleSelecionarAvatar = (e) => {
    const arquivo = e.target.files[0];
    if (arquivo) {
      setArquivoAvatar(arquivo);
      setPreviewAvatar(URL.createObjectURL(arquivo));
    }
  };

  // ==========================================
  // SALVAR CONFIGURAÇÕES (SALVA FOTO DE PERFIL E SENHA NOVA)
  // ==========================================
  const salvar = async () => {
    if (aba === 'senha') {
      if (novaSenha !== confirmarSenha) return alert('As senhas não coincidem!');
      if (!senhaAtual) return alert('Digite sua senha atual.');
    }

    setSalvando(true);
    try {
      const formData = new FormData();
      if (aba === 'senha') {
        formData.append('senha_atual', senhaAtual);
        formData.append('nova_senha', novaSenha);
      }
      if (aba === 'perfil' && arquivoAvatar) {
        formData.append('avatar', arquivoAvatar);
      }

      const res = await fetch('http://localhost:3333/api/usuario/configuracoes', {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }, 
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar');

      // ATUALIZA A FOTO DE PERFIL DO USUARIO NO LOCALSTORAGE 
      const userAtualizado = { ...user, foto_url: data.foto_url || user.foto_url };
      localStorage.setItem('user', JSON.stringify(userAtualizado));
      window.dispatchEvent(new Event('storage'));

      alert('Configurações salvas!');
      setSenhaAtual(''); setNovaSenha(''); setConfirmarSenha('');
    } catch (err) {
      alert('Erro: ' + err.message);
    } finally {
      setSalvando(false);
    }
  };

  // ==========================================
  // PARTE VISUAL
  // ==========================================
  return (
    <div className="cfg-container">

      {/* CABEÇALHO */}
      <div className="cfg-header-row">
        <button onClick={() => navigate('/')} className="cfg-btn cfg-btn-voltar">← Voltar</button>
        <h1 className="cfg-header-titulo">Configurações</h1>
      </div>

      {/* ABAS */}
      <div className="cfg-abas">
        {[['perfil', 'Perfil'], ['senha', 'Senha'], ['aparencia', 'Aparência']].map(([id, label]) => (
          <button key={id} className={aba === id ? 'cfg-btn-ativo' : 'cfg-btn'} onClick={() => setAba(id)}>
            {label}
          </button>
        ))}
      </div>

      {/* ABA PERFIL */}
      {aba === 'perfil' && (
        <div>
          <div className="cfg-foto-preview-wrapper">
            <div className="cfg-foto-preview">
              {previewAvatar
                ? <img src={previewAvatar} alt="foto" />
                : <div className="cfg-foto-preview-placeholder">👤</div>
              }
            </div>
            <p className="cfg-foto-preview-nome">{user.nome}</p>
            <button className="cfg-btn-trocar-foto" onClick={() => inputAvatarRef.current.click()}>
              Trocar foto de perfil
            </button>
            <input
              type="file"
              accept="image/*"
              ref={inputAvatarRef}
              onChange={handleSelecionarAvatar}
              style={{ display: 'none' }}
            />
          </div>

          <button className="cfg-btn-salvar" onClick={salvar} disabled={salvando || !arquivoAvatar}>
            {salvando ? 'Salvando...' : 'Salvar Foto de Perfil'}
          </button>
        </div>
      )}

      {/* ABA SENHA */}
      {aba === 'senha' && (
        <div>
          <label className="cfg-label">Senha atual</label>
          <input className="cfg-input" type="password" placeholder="Digite sua senha atual" value={senhaAtual} onChange={e => setSenhaAtual(e.target.value)} />

          <label className="cfg-label">Nova senha</label>
          <input className="cfg-input" type="password" placeholder="Digite a nova senha" value={novaSenha} onChange={e => setNovaSenha(e.target.value)} />

          <label className="cfg-label">Confirmar nova senha</label>
          <input className="cfg-input" type="password" placeholder="Confirme a nova senha" value={confirmarSenha} onChange={e => setConfirmarSenha(e.target.value)} />

          <button className="cfg-btn-salvar" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando...' : 'Alterar Senha'}
          </button>
        </div>
      )}

      {/* ABA APARÊNCIA (ARRUMAR TEMA CLARO) */}
      {aba === 'aparencia' && (
        <div>
          <div className="cfg-tema-row">
            <div>
              <p className="cfg-tema-titulo">Tema do Sistema</p>
              <p className="cfg-tema-descricao">Escolha como a plataforma deve aparecer para você</p>
            </div>
          </div>

          <div className="cfg-tema-opcoes">
            <div
              className={`cfg-tema-card ${tema === 'escuro' ? 'selecionado' : ''}`}
              onClick={() => setTema('escuro')}
            >
              <div className="cfg-tema-card-icone">🌙</div>
              <div className="cfg-tema-card-nome">Escuro</div>
            </div>
            <div
              className={`cfg-tema-card ${tema === 'claro' ? 'selecionado' : ''}`}
              onClick={() => setTema('claro')}
            >
              <div className="cfg-tema-card-icone">☀️</div>
              <div className="cfg-tema-card-nome">Claro</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Configuracoes;

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import '../styles/Login.css';

// CHECA SE O USUARIO EXISTE NO LOCALSTORAGE, SE SIM, REDIRECIONA PARA A HOME
function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  // ==========================================
  // LOGIN
  // ==========================================
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      // ENVIA OS DADOS PARA O BACK
      const res = await axios.post('http://localhost:3333/api/login', { email, senha });

      // SALVA O LOGIN NO NAVEGADOR
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      // REDIRECIONA CONFORME O PAPEL DO USUÁRIO
      if (res.data.user.papel === 'admin') {
        navigate('/admin');
      } else if (res.data.user.papel === 'escola') {
        navigate('/');
      } else if (res.data.user.papel === 'professor') {
        navigate('/');
      } else {
        navigate('/');
      }
    } catch (err) {
      alert('erro ao fazer login: ' + (err.response?.data?.error || 'verifique suas credenciais'));
    }
  };

  // ==========================================
  // PARTE VISUAL
  // ==========================================
  return (
    <div className="login-wrapper">
      <div className="overlay"></div>
      <div className="login-card">
        <h2>Streaming Edu</h2>
        <p className="login-card-subtitulo">faça login para acessar suas aulas</p>

        <form className="card-content" onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Seu e-mail"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Sua senha"
            required
            value={senha}
            onChange={e => setSenha(e.target.value)}
          />
          <button type="submit" className="btn-acessar">Entrar</button>
        </form>

      </div>
    </div>
  );
}

export default Login;

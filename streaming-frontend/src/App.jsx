import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Login from './pages/Login';
import UploadVideos from './pages/UploadVideos';
import VideoPlayer from './pages/VideoPlayer';
import GerenciarEscola from './pages/GerenciarEscola';
import './App.css';
import Admin from './pages/Admin';
import Configuracoes from './pages/Configuracoes';
import PerfilProfessor from './pages/PerfilProfessor';
import MeuCurso from './pages/MeuCurso';
import Explorar from './pages/Explorar';

// FUNÇÃO PARA CHECAR O LOGIN
const getUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

// BLOQUEIA USUÁRIOS QUE NÃO ESTÃO LOGADOS
const PrivateRoute = ({ allowedRoles }) => {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.papel)) return <Navigate to="/" replace />;
  return <Outlet />;
};

// LAYOUT COM HEADER PARA ROTAS PROTEGIDAS DA APLICAÇÃO
const MainLayout = () => {
  return (
    <>
      <Header />
      <div className="main-layout">
        <main className="content">
          <Outlet />
        </main>
      </div>
    </>
  );
};

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          {/* ROTAS PÚBLICAS */}
          <Route path="/login" element={<Login />} />

          {/* PAINEL DO ADMIN */}
          <Route element={<PrivateRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<Admin />} />
          </Route>

          {/* PAINEL DA ESCOLA */}
          <Route element={<PrivateRoute allowedRoles={['escola']} />}>
            <Route path="/gerenciarEscola" element={<GerenciarEscola />} />
          </Route>

          {/* PAINEL DO PROFESSOR */}
          <Route element={<PrivateRoute allowedRoles={['professor']} />}>
            <Route path="/professor" element={<UploadVideos />} />
          </Route>

          {/* ROTAS COM LAYOUT PADRÃO (HEADER + CONTEÚDO) */}
          <Route element={<PrivateRoute allowedRoles={['aluno', 'professor', 'escola']} />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/video/:id" element={<VideoPlayer />} />
              <Route path="/configuracoes" element={<Configuracoes />} />
              <Route path="/professor/:id" element={<PerfilProfessor />} />
              <Route path="/meu-curso" element={<MeuCurso />} />
              <Route path="/explorar" element={<Explorar />} />
            </Route>
          </Route>
        </Routes>
      </div>
    </Router>
  );
}

export default App;
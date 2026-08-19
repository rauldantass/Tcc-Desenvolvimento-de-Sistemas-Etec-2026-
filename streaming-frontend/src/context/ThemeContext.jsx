// ==========================================
// CONTEXTO GLOBAL DE TEMA (CLARO / ESCURO)
// ==========================================
// Guarda o tema escolhido pelo usuário no localStorage (persiste entre
// sessões) e aplica um atributo data-theme no <html>, que é lido pelas
// variáveis CSS definidas em styles/theme.css para repintar toda a aplicação.

import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

const CHAVE_LOCALSTORAGE = 'tema_streaming_edu';

export function ThemeProvider({ children }) {
  // ESTADO INICIAL: lê do localStorage, senão cai no tema escuro (padrão da plataforma)
  const [tema, setTema] = useState(() => {
    return localStorage.getItem(CHAVE_LOCALSTORAGE) || 'escuro';
  });

  // SEMPRE QUE O TEMA MUDAR: salva no localStorage e atualiza o atributo no <html>
  useEffect(() => {
    localStorage.setItem(CHAVE_LOCALSTORAGE, tema);
    document.documentElement.setAttribute('data-theme', tema);
  }, [tema]);

  const alternarTema = () => {
    setTema(prev => (prev === 'escuro' ? 'claro' : 'escuro'));
  };

  return (
    <ThemeContext.Provider value={{ tema, setTema, alternarTema }}>
      {children}
    </ThemeContext.Provider>
  );
}

// HOOK DE CONVENIÊNCIA PARA USAR O TEMA EM QUALQUER COMPONENTE
export function useTheme() {
  const contexto = useContext(ThemeContext);
  if (!contexto) throw new Error('useTheme precisa ser usado dentro de um ThemeProvider');
  return contexto;
}

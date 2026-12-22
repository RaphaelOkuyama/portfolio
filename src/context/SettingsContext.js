'use client';
import { createContext, useContext, useState, useEffect, useSyncExternalStore } from 'react';
import { resumeData } from '../data/resume';
import { normalizeTheme } from '../lib/palette';
import { LANG_KEY } from '../lib/themeBoot';

const SettingsContext = createContext();

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Storage bloqueado (aba privada etc.): o tema só não persiste
  }
}

// Idioma: quem manda é o data-language do <html>, que o script do <head> escreve antes da hidratação
// (o salvo ou o do navegador). Com useSyncExternalStore cada bloco em <Suspense> hidrata no português
// do servidor e só então troca; num estado do React, os que hidratavam por último já achavam 'en' e
// eram refeitos do zero (erro #418)
const languageListeners = new Set();
const subscribeLanguage = (listener) => {
  languageListeners.add(listener);
  return () => languageListeners.delete(listener);
};
const readLanguage = () => (document.documentElement.getAttribute('data-language') === 'en' ? 'en' : 'pt');
const serverLanguage = () => 'pt';

// Alternar idioma: a escolha fica salva para a próxima visita. Leitores de tela e tradutores seguem o lang
function toggleLanguage() {
  const next = readLanguage() === 'pt' ? 'en' : 'pt';
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {
    // Storage bloqueado: o idioma só não persiste
  }
  document.documentElement.lang = next === 'pt' ? 'pt-BR' : 'en';
  document.documentElement.setAttribute('data-language', next);
  languageListeners.forEach((notify) => notify());
}

export function SettingsProvider({ children }) {
  const [theme, setTheme] = useState('night');

  // Alternar 昼/夜
  const toggleTheme = () => {
    const next = theme === 'night' ? 'day' : 'night';
    setTheme(next);
    applyTheme(next);
  };

  // Carregar preferência salva (aceita valores antigos 'dark'/'light')
  useEffect(() => {
    let saved = null;
    try {
      saved = localStorage.getItem('theme');
    } catch {
      saved = null;
    }
    const initial = normalizeTheme(saved);
    setTheme(initial);
    applyTheme(initial);
  }, []);

  return (
    <SettingsContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => {
  const language = useSyncExternalStore(subscribeLanguage, readLanguage, serverLanguage);
  return { ...useContext(SettingsContext), language, toggleLanguage, currentData: resumeData[language] };
};

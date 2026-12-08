import { useState, useEffect } from 'react';
import translations from './translations';

export const useLanguage = () => {
  const [lang, setLang] = useState(localStorage.getItem('ks_lang') || 'en');

  useEffect(() => {
    const syncLang = () => setLang(localStorage.getItem('ks_lang') || 'en');
    window.addEventListener('languageChange', syncLang);
    return () => window.removeEventListener('languageChange', syncLang);
  }, []);

  const changeLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem('ks_lang', newLang);
    window.dispatchEvent(new Event('languageChange'));
  };

  const t = translations[lang] || translations.en;
  return { lang, t, changeLanguage };
};
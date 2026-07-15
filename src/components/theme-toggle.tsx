'use client';

import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
const key = 'geo-crm-theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    const saved = window.localStorage.getItem(key) as Theme | null;
    const value = saved === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = value;
    setTheme(value);
  }, []);
  function toggle() {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem(key, next);
    setTheme(next);
  }
  return <button className="theme-toggle" onClick={toggle} aria-label="切换明暗主题">{theme === 'light' ? '深色' : '浅色'}</button>;
}

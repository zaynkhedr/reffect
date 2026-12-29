/**
 * Dark and light, one behaviour for every app on the domain: the saved choice under one key, or else the
 * system's, and every open page follows a change at once.
 */
import { color, light } from './tokens';

const KEY = 'theme';
type Theme = 'dark' | 'light';

/** Inline in <body>, before the first paint. */
export const themeScript = `(function(){var t;try{t=localStorage.getItem('${KEY}')}catch(e){}if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='light'?'${light.canvas}':'${color.canvas}'})()`;

function saved(): Theme | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? light.canvas! : color.canvas);
}

export function toggleTheme() {
  const next: Theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  apply(next);
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Storage is blocked: the choice lasts for this page only.
  }
}

/**
 * Keeps this page in step: with the system, with a choice made in another tab, and with one made
 * elsewhere before the browser's Back restored this page. Returns the cleanup.
 */
export function watchTheme(): () => void {
  const media = matchMedia('(prefers-color-scheme: light)');
  const sync = () => apply(saved() ?? (media.matches ? 'light' : 'dark'));
  sync();
  media.addEventListener('change', sync);
  window.addEventListener('storage', sync);
  window.addEventListener('pageshow', sync);
  return () => {
    media.removeEventListener('change', sync);
    window.removeEventListener('storage', sync);
    window.removeEventListener('pageshow', sync);
  };
}

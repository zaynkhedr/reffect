import type { Locale } from './routing';

// Each language is named in its own language. Record<Locale, ...> makes the compiler
// fail until every locale in routing.ts has an entry here.
export const LANGUAGES: Record<Locale, { label: string }> = {
  en: { label: 'English' },
  ar: { label: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629' },
  de: { label: 'Deutsch' },
  es: { label: 'Español' },
  fr: { label: 'Français' },
  ja: { label: '日本語' },
  ko: { label: '한국어' },
  zh: { label: '中文' },
  fa: { label: 'فارسی' },
  he: { label: 'עברית' },
  ru: { label: 'Русский' },
  it: { label: 'Italiano' },
  'pt-BR': { label: 'Português (Brasil)' },
  'pt-PT': { label: 'Português (Portugal)' },
  hi: { label: 'हिन्दी' },
};

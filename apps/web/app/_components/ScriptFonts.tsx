'use client';

import { useLocale } from 'next-intl';
import { useEffect } from 'react';

// Each import is its own chunk, so a visitor downloads the Hebrew, Devanagari and CJK rules only for the language they read.
const LOADERS: Record<string, () => unknown> = {
  he: () => Promise.all([import('@fontsource-variable/noto-sans-hebrew/index.css'), import('@fontsource-variable/noto-serif-hebrew/index.css')]),
  hi: () => Promise.all([import('@fontsource-variable/noto-sans-devanagari/index.css'), import('@fontsource-variable/noto-serif-devanagari/index.css')]),
  ja: () => Promise.all([import('@fontsource-variable/noto-sans-jp/index.css'), import('@fontsource-variable/noto-serif-jp/index.css')]),
  ko: () => Promise.all([import('@fontsource-variable/noto-sans-kr/index.css'), import('@fontsource-variable/noto-serif-kr/index.css')]),
  zh: () => Promise.all([import('@fontsource-variable/noto-sans-sc/index.css'), import('@fontsource-variable/noto-serif-sc/index.css')]),
};

export function ScriptFonts() {
  const locale = useLocale();
  useEffect(() => {
    void LOADERS[locale]?.();
  }, [locale]);
  return null;
}

'use client';

import { useLocale } from 'next-intl';
import { useEffect } from 'react';

/** Remembers the language of the page being read, so the studio opens in the same one. */
export function LocaleCookie() {
  const locale = useLocale();
  useEffect(() => {
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; samesite=lax`;
  }, [locale]);
  return null;
}

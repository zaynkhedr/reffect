'use client';

import { useTranslations } from 'next-intl';
import { useLayoutEffect } from 'react';
import { toggleTheme, watchTheme } from '@reffect/design/theme';
import { focusRing } from '@/lib/ui';

/** Switches between dark and light. Until it is used, the page follows the system. */
export function ThemeToggle() {
  const t = useTranslations('nav');

  // Also restores the theme after a language change, which renders <html> again.
  useLayoutEffect(() => watchTheme(), []);

  const icon = { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
  return (
    <button type="button" onClick={toggleTheme} aria-label={t('theme')} title={t('theme')} className={`text-fg-muted hover:text-fg inline-flex size-8 items-center justify-center rounded-full ${focusRing}`}>
      <svg {...icon} className="[[data-theme=light]_&]:hidden">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg {...icon} className="hidden [[data-theme=light]_&]:block">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    </button>
  );
}

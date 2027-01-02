'use client';

import { useTranslations } from 'next-intl';
import { ThemeToggle as Toggle } from '@diamotion/design/react';
import { focusRing } from '@diamotion/design/styles';

/** The shared toggle, named in the page's language. */
export function ThemeToggle() {
  const t = useTranslations('nav');
  return <Toggle aria-label={t('theme')} title={t('theme')} className={`text-fg-muted hover:text-fg inline-flex size-8 items-center justify-center rounded-full ${focusRing}`} />;
}

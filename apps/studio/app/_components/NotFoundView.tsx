'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { LOCALES, T, useLocale } from '../_lib/strings';
import { Logo } from '@reffect/design/react';
import { pillPrimary } from '@reffect/design/styles';

/**
 * The page for an address that leads nowhere, and for a project this browser does not have. Same look as the
 * site's 404: the logo, a ghosted number that never competes with the message, one way back. Nothing animates.
 */
export function NotFoundView({ kind = 'page' }: { kind?: 'page' | 'project' }) {
  const locale = useLocale();
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = LOCALES[locale].dir;
  }, [locale]);

  return (
    <main className="bg-canvas text-fg mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-6 px-6 pb-16 text-center">
      <Logo size={40} />
      <p dir="ltr" aria-hidden="true" className="from-raised bg-linear-to-b to-transparent bg-clip-text text-8xl leading-none font-semibold tracking-tighter text-transparent select-none sm:text-9xl">404</p>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{kind === 'project' ? T.notFoundProjectTitle : T.notFoundTitle}</h1>
      <p className="text-fg-muted max-w-sm text-sm sm:text-base">{kind === 'project' ? T.notFoundProjectBody : T.notFoundBody}</p>
      <Link href="/" className={`${pillPrimary} h-11 px-8 text-sm`}>{T.notFoundCta}</Link>
    </main>
  );
}

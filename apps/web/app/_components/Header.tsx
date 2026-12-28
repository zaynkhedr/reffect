import { ACCOUNTS } from '@/lib/config';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ThemeToggle } from './ThemeToggle';
import { LocaleMenu } from './LocaleMenu';
import { Logo } from './Logo';

/** Marketing-site header: language, sign in, sign up. */
export function Header() {
  const t = useTranslations('nav');
  return (
    <header className="sticky top-0 z-40">
      {/* Progressive glass, as on iOS, kept 8px clear of the rules: strongest at the top, gone below the bar. */}
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between border-x border-[var(--site-line)] px-4 sm:px-8">
        {/* The 8px beside the glass stays plain, so lines scrolling past don't leave stubs there. */}
        <span aria-hidden className="from-canvas pointer-events-none absolute inset-y-0 start-0 -z-10 w-2 bg-linear-to-b from-75% to-transparent" />
        <span aria-hidden className="from-canvas pointer-events-none absolute inset-y-0 end-0 -z-10 w-2 bg-linear-to-b from-75% to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-2 top-0 -z-10 h-24">
          <div className="absolute inset-0 backdrop-blur-xs [mask-image:linear-gradient(to_bottom,black_50%,transparent)]" />
          <div className="absolute inset-0 backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_25%,transparent_75%)]" />
          <div className="absolute inset-0 backdrop-blur-xl backdrop-saturate-150 [mask-image:linear-gradient(to_bottom,black,transparent_50%)]" />
        </div>
      <Link href="/" className="flex items-center rounded-md" aria-label="Reffect">
        <Logo size="sm" wordmark />
      </Link>
      <nav className="flex items-center gap-2">
        <ThemeToggle />
        <LocaleMenu />
        {ACCOUNTS && (
          <>
            {/* On phones only the primary action stays; the sign-up page links to sign in. */}
            <Link
              href="/signin"
              className="text-fg-muted hover:text-fg hidden rounded-md h-8 items-center px-3 text-xs xs:inline-flex"
            >
              {t('signin')}
            </Link>
            <Link
              href="/signup"
              className="hover:bg-fg-muted ms-2 inline-flex h-8 items-center rounded-full bg-fg px-4 text-xs font-medium text-canvas"
            >
              {t('signup')}
            </Link>
          </>
        )}
      </nav>
      </div>
    </header>
  );
}

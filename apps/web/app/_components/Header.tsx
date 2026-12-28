import { ACCOUNTS } from '@/lib/config';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { LocaleMenu } from './LocaleMenu';
import { Logo } from './Logo';

/** Marketing-site header: language, sign in, sign up. */
export function Header() {
  const t = useTranslations('nav');
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--site-line)] bg-[var(--site-ground)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
      <Link href="/" className="rounded-md" aria-label="Reffect">
        <span className="inline-block grayscale brightness-200">
        <Logo size="sm" wordmark />
        </span>
      </Link>
      <nav className="flex items-center gap-1">
        <LocaleMenu />
        {ACCOUNTS && (
          <>
            {/* On phones only the primary action stays; the sign-up page links to sign in. */}
            <Link
              href="/signin"
              className="text-fg-muted hover:text-fg hidden rounded-md px-3 py-1.5 text-xs xs:inline-flex"
            >
              {t('signin')}
            </Link>
            <Link
              href="/signup"
              className="hover:bg-fg-muted ms-1 rounded-full bg-white px-4 py-1.5 text-xs font-medium text-black"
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

import { Link } from '@/i18n/navigation';
import { ThemeToggle } from './ThemeToggle';
import { LocaleMenu } from './LocaleMenu';
import { Logo } from '@diamotion/design/react';

/** Logo and language only. Used on the auth pages and the not-found page. */
export function MinimalHeader() {
  return (
    <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <Link href="/" className="flex items-center rounded-md" aria-label="Diamotion">
        <Logo size="sm" wordmark />
      </Link>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <LocaleMenu />
      </div>
    </header>
  );
}

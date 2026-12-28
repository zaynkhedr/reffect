import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { STUDIO_URL } from '@/lib/config';
import { Logo } from './Logo';

const link = 'text-fg-muted hover:text-fg text-sm';

export function Footer() {
  const t = useTranslations('footer');
  const column = (title: string, children: React.ReactNode) => (
    <nav aria-label={title} className="flex flex-col items-start gap-4">
      <h2 className="text-fg text-sm font-semibold">{title}</h2>
      {children}
    </nav>
  );
  return (
    <footer className="border-t border-[var(--site-line)] bg-[var(--site-raised)]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-10 py-12 sm:grid-cols-3">
          {column(t('product'), <>
            <Link href="/" className={link}>{t('home')}</Link>
            <a href={STUDIO_URL} className={link}>{t('studio')}</a>
          </>)}
          {column(t('project'), <>
            <Link href="/about" className={link}>{t('about')}</Link>
            <a href="/sitemap.xml" className={link}>{t('sitemap')}</a>
          </>)}
          {column(t('legal'), <>
            <Link href="/terms" className={link}>{t('terms')}</Link>
            <Link href="/privacy" className={link}>{t('privacy')}</Link>
          </>)}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--site-line)] py-6">
          <p className="text-fg-muted text-xs"><bdi dir="ltr">© {new Date().getFullYear()} Reffect</bdi> · {t('rights')}</p>
          <Logo wordmark />
        </div>
      </div>
    </footer>
  );
}

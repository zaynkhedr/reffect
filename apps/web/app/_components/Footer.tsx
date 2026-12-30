import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { STUDIO_URL, FOUNDER } from '@/lib/config';
import { Logo } from '@reffect/design/react';

const link = 'text-sm text-fg-muted hover:text-fg';

export function Footer() {
  const t = useTranslations('footer');
  const column = (title: string, children: React.ReactNode) => (
    <nav aria-label={title} className="flex flex-col items-start gap-2">
      <h2 className="text-fg text-sm font-semibold">{title}</h2>
      {children}
    </nav>
  );
  const social = (host: string) => FOUNDER.links.find((url) => url.includes(host))!;
  const away = (label: string, url: string) => <a href={url} target="_blank" rel="noreferrer" className={link}>{label}</a>;
  return (
    <footer className="border-t border-[var(--site-line)]">
      <div className="mx-auto max-w-6xl border-x border-[var(--site-line)] px-4 pt-16 pb-8 sm:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1"><Logo /></div>
          {column(t('product'), <>
            <Link href="/" className={link}>{t('home')}</Link>
            <a href={STUDIO_URL} className={link}>{t('studio')}</a>
          </>)}
          {column(t('project'), <>
            <Link href="/about" className={link}>{t('about')}</Link>
            <Link href="/changelog" className={link}>{t('changelog')}</Link>
            <Link href="/developers" className={link}>{t('developers')}</Link>
            <Link href="/support" className={link}>{t('support')}</Link>
            <a href="/sitemap.xml" className={link}>{t('sitemap')}</a>
          </>)}
          {column(t('legal'), <>
            <Link href="/privacy" className={link}>{t('privacy')}</Link>
            <Link href="/terms" className={link}>{t('terms')}</Link>
          </>)}
          {column(t('connect'), <>
            {away('X', social('x.com'))}
            {away('YouTube', social('youtube.com'))}
            {away('LinkedIn', social('linkedin.com'))}
            {away('Product Hunt', social('producthunt.com'))}
          </>)}
        </div>
        <div className="-mx-4 mt-16 border-t border-[var(--site-line)] px-4 pt-8 sm:-mx-8 sm:px-8">
          <p className="text-center text-xs text-fg-subtle"><bdi dir="ltr">© {new Date().getFullYear()} Reffect</bdi></p>
        </div>
      </div>
    </footer>
  );
}

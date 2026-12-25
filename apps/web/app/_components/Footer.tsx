import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { GITHUB_URL, STUDIO_URL } from '@/lib/config';
import { Logo } from './Logo';

const link = 'text-fg-muted hover:text-fg text-sm';

export function Footer() {
  const t = useTranslations('footer');
  const column = (title: string, children: React.ReactNode) => (
    <nav aria-label={title} className="flex flex-col items-start gap-3">
      <h2 className="text-fg text-xs font-semibold">{title}</h2>
      {children}
    </nav>
  );
  return (
    <footer className="px-4 pb-4">
      <div className="bg-white/[0.05] mx-auto max-w-5xl overflow-hidden rounded-3xl">
        {/* the three brand colours, as the card's top edge */}
        <div aria-hidden className="flex h-1"><span className="bg-cyan flex-[3]" /><span className="bg-amber flex-[2]" /><span className="bg-crimson flex-1" /></div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 p-8 sm:grid-cols-3 md:grid-cols-[2fr_1fr_1fr_1fr] md:p-10">
          <div className="col-span-2 flex flex-col items-start gap-3 sm:col-span-3 md:col-span-1">
            <Logo wordmark />
            <p className="text-fg-muted max-w-60 text-sm leading-relaxed">{t('service')}</p>
          </div>
          {column(t('product'), <>
            <Link href="/" className={link}>{t('home')}</Link>
            <a href={STUDIO_URL} className={link}>{t('studio')}</a>
          </>)}
          {column(t('legal'), <>
            <Link href="/terms" className={link}>{t('terms')}</Link>
            <Link href="/privacy" className={link}>{t('privacy')}</Link>
          </>)}
          {column(t('project'), <>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={link}>GitHub</a>
            <a href="/sitemap.xml" className={link}>{t('sitemap')}</a>
          </>)}
        </div>
        <p className="text-fg-muted border-white/10 border-t px-8 py-4 text-xs md:px-10"><bdi dir="ltr">© {new Date().getFullYear()} Reffect</bdi> · {t('rights')}</p>
      </div>
    </footer>
  );
}

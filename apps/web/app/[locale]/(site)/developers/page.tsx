import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { emphasize, TextPage, TextSection } from '@/app/_components/TextPage';
import { routing } from '@/i18n/routing';
import { FOUNDER } from '@/lib/config';
import { ctaClass, focusRing } from '@reffect/design/styles';

const AREAS = [
  ['TypeScript', 'engine'],
  ['React', 'studio'],
  ['Next.js', 'web'],
  ['Kotlin', 'android'],
  ['CSS', 'design'],
] as const;
/** Where applications are received: the founder's profiles from content/team.json. */
const contact = (host: string) => FOUNDER.links.find((url) => new URL(url).hostname.replace('www.', '') === host)!;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}/developers`]));
  return { alternates: { canonical: `/${locale}/developers`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/developers` } } };
}

export default function Developers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = useTranslations('developers');

  return (
    <TextPage
      title={t('title')}
      lead={
        <div className="flex flex-col items-start gap-6">
          <p>{emphasize(t('lead'))}</p>
          <div className="flex flex-wrap items-center gap-3">
            <a href={contact('linkedin.com')} target="_blank" rel="noreferrer" className={ctaClass}>{t('linkedin')}</a>
            <a href={contact('x.com')} target="_blank" rel="noreferrer" className={`border-line text-fg-muted hover:text-fg hover:bg-panel inline-flex h-10 items-center rounded-full border px-4 text-sm ${focusRing}`}>{t('x')}</a>
          </div>
        </div>
      }
    >
      <TextSection title={t('areasTitle')}>
        <ul className="flex flex-col">
          {AREAS.map(([tool, key]) => (
            <li key={key} className="flex flex-col gap-1 border-b border-[var(--site-line)] py-3 first:pt-0 last:border-b-0 sm:flex-row sm:gap-4">
              <bdi dir="ltr" className="text-fg w-28 shrink-0 font-mono text-sm">{tool}</bdi>
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      </TextSection>
      <TextSection title={t('lookTitle')}>
        <ul className="flex list-disc flex-col gap-2 ps-5">
          {(['look1', 'look2', 'look3'] as const).map((key) => <li key={key}>{t(key)}</li>)}
        </ul>
      </TextSection>
      <TextSection title={t('joinTitle')}>
        <ol className="flex list-decimal flex-col gap-2 ps-5">
          {(['join1', 'join2', 'join3'] as const).map((key) => <li key={key}>{t(key)}</li>)}
        </ol>
        <p className="text-sm">{t('terms')}</p>
      </TextSection>
    </TextPage>
  );
}

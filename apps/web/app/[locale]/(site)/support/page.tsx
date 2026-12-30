import { hasLocale, useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { TextPage, TextSection } from '@/app/_components/TextPage';
import { routing } from '@/i18n/routing';
import { FOUNDER } from '@/lib/config';
import { focusRing } from '@reffect/design/styles';

/** Public reports, the same place the studio's feedback dialog opens. */
const REPORT_URL = 'https://github.com/zaynovich/reffect-feedback/issues/new';
const QUESTIONS = [1, 2, 3, 4, 5, 6] as const;
const SHORTCUTS = [
  ['Ctrl + K', 'kSearch'],
  ['Space', 'kPlay'],
  ['S', 'kSplit'],
  ['Delete', 'kDelete'],
  ['Ctrl + Z', 'kUndo'],
] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'support' });
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}/support`]));
  return {
    title: `${t('title')} | Reffect`,
    description: t('lead'),
    alternates: { canonical: `/${locale}/support`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/support` } },
  };
}

export default function Support({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = useTranslations('support');
  const social = (host: string) => FOUNDER.links.find((url) => url.includes(host))!;
  const contacts = [
    [REPORT_URL, t('report')],
    [social('x.com'), t('x')],
    [social('linkedin.com'), t('linkedin')],
  ] as const;

  return (
    <TextPage title={t('title')} lead={<p>{t('lead')}</p>}>
      <TextSection title={t('faqTitle')}>
        <div className="flex flex-col">
          {QUESTIONS.map((n) => (
            <details key={n} className="border-b border-[var(--site-line)] py-4 first:pt-0 last:border-b-0 last:pb-0">
              <summary className={`text-fg rounded-sm font-semibold ${focusRing}`}>{t(`q${n}`)}</summary>
              <p className="pt-3">{t(`a${n}`)}</p>
            </details>
          ))}
        </div>
      </TextSection>
      <TextSection title={t('keysTitle')}>
        <dl className="flex flex-col">
          {SHORTCUTS.map(([keys, label]) => (
            <div key={label} className="flex items-center justify-between gap-4 border-b border-[var(--site-line)] py-3 first:pt-0 last:border-b-0 last:pb-0">
              <dt>{t(label)}</dt>
              <dd><kbd className="border-line bg-panel text-fg rounded-sm border px-2 py-1 font-mono text-xs"><bdi dir="ltr">{keys}</bdi></kbd></dd>
            </div>
          ))}
        </dl>
      </TextSection>
      <TextSection title={t('contactTitle')}>
        <p>{t('contact')}</p>
        <ul className="flex flex-wrap gap-2 text-sm">
          {contacts.map(([url, label]) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer" className={`border-line-strong text-fg hover:bg-raised inline-flex h-10 items-center rounded-full border px-4 font-medium ${focusRing}`}>{label}</a>
            </li>
          ))}
        </ul>
      </TextSection>
    </TextPage>
  );
}

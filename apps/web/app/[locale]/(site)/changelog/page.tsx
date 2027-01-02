import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use, type ReactNode } from 'react';
import { cardEdge, emphasize, TextPage } from '@/app/_components/TextPage';
import { routing } from '@/i18n/routing';

// Oldest first: the list reads as the road from what shipped to what comes next.
const RELEASES = [
  { id: 'web', version: 'v1.0', status: 'released' },
  { id: 'mobile', version: 'v1.0 Mobile', status: 'inProgress' },
  { id: 'next', version: 'v1.1 – v1.3', status: 'planned' },
] as const;

// Monochrome on purpose: the status reads from its label, then from a filled, half-filled or empty mark.
const STATUS = {
  released: { badge: 'border-fg text-fg', mark: 'bg-fg' },
  inProgress: { badge: 'border-line-strong text-fg', mark: 'bg-linear-to-r from-fg from-50% to-transparent to-50%' },
  planned: { badge: 'border-line-strong border-dashed text-fg-muted', mark: '' },
} as const;

// Latin terms keep their own direction, so that "C++" stays "C++" inside right-to-left text.
const TERMS = /(@diamotion\/engine|Fungus Framework|C\+\+)/;
const isolate = (text: string): ReactNode =>
  text.split(TERMS).map((part, i) => (i % 2 ? <bdi key={i} dir="ltr">{part}</bdi> : part));

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}/changelog`]));
  return { alternates: { canonical: `/${locale}/changelog`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/changelog` } } };
}

export default function Changelog({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = useTranslations('changelog');

  return (
    <TextPage title={t('title')} lead={<p>{emphasize(t('lead'))}</p>}>
      {RELEASES.map(({ id, version, status }) => (
        <section key={id} className="relative grid rounded-xl md:grid-cols-3">
          {cardEdge}
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 pt-8 sm:px-8 md:flex-col md:items-start md:justify-start md:border-e md:border-[var(--site-line)] md:py-12">
            <h2 className="text-fg text-2xl font-bold tabular-nums"><bdi dir="ltr">{version}</bdi></h2>
            <p className={`inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm ${STATUS[status].badge}`}>
              <span aria-hidden className={`border-fg size-2 rounded-full border ${STATUS[status].mark}`} />
              {t(`status.${status}`)}
            </p>
          </div>
          <p className="text-fg-muted max-w-2xl px-4 py-8 leading-relaxed sm:px-8 md:col-span-2 md:py-12">{isolate(t(`releases.${id}`))}</p>
        </section>
      ))}
    </TextPage>
  );
}

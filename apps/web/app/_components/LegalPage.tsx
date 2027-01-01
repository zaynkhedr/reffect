import { useFormatter, useMessages, useTranslations } from 'next-intl';
import { LEGAL } from '@/lib/config';
import { Contents } from './Contents';
import { cardEdge, emphasize, TextPage } from './TextPage';

/** A formal document: publication details, contents, then numbered sections (1.) and clauses (1.1). */
export function LegalPage({ page }: { page: 'terms' | 'privacy' }) {
  const t = useTranslations('legalMeta');
  const footer = useTranslations('footer');
  const format = useFormatter();
  // Each section is its title followed by its clauses.
  const sections = (useMessages().legalPages as Record<'terms' | 'privacy', string[][]>)[page];
  const titles = sections.map(([title]) => title!);
  const date = (iso: string) => (
    <time dateTime={iso}>{format.dateTime(new Date(iso), { dateStyle: 'long', timeZone: 'UTC', numberingSystem: 'latn' })}</time>
  );
  const details = [
    [t('version'), <bdi key="v">{LEGAL.version}</bdi>],
    [t('effective'), date(LEGAL.effective)],
    [t('updated'), date(LEGAL.updated)],
    [t('publisher'), <bdi key="p">{LEGAL.publisher}</bdi>],
  ] as const;

  return (
    <TextPage
      title={footer(page)}
      lead={
        <dl className="grid grid-cols-2 gap-4 text-sm sm:flex sm:flex-wrap sm:gap-12">
          {details.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-2">
              <dt className="text-fg-subtle text-xs">{label}</dt>
              <dd className="text-fg font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      }
    >
      <div className="grid gap-3 md:grid-cols-3">
        <nav aria-label={t('contents')} className="relative rounded-xl px-4 py-8 sm:px-8 md:py-12">
          {cardEdge}
          <div className="flex flex-col gap-4 md:sticky md:top-24">
            <h2 className="text-fg text-sm font-semibold">{t('contents')}</h2>
            <Contents titles={titles} />
          </div>
        </nav>
        <article className="flex flex-col gap-3 md:col-span-2">
          {sections.map(([title, ...clauses], i) => (
            <section key={title} id={`section-${i + 1}`} tabIndex={-1} className="relative flex scroll-mt-16 outline-none flex-col gap-4 rounded-xl px-4 py-8 sm:px-8 md:py-12">
              {cardEdge}
              <h2 className="text-fg flex gap-2 text-lg font-semibold">
                <bdi dir="ltr" className="w-8 shrink-0 tabular-nums">{i + 1}.</bdi>
                <span>{title}</span>
              </h2>
              {clauses.map((clause, j) => (
                <p key={clause} className="text-fg-muted flex gap-2 leading-relaxed">
                  <bdi dir="ltr" className="text-fg-subtle w-8 shrink-0 tabular-nums">{i + 1}.{j + 1}</bdi>
                  <span className="max-w-xl">{emphasize(clause)}</span>
                </p>
              ))}
            </section>
          ))}
        </article>
      </div>
    </TextPage>
  );
}

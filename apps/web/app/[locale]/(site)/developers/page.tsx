import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { routing } from '@/i18n/routing';
import { FOUNDER } from '@/lib/config';
import { CLIP_TINT, ctaClass, focusRing, TRACK_FILL } from '@reffect/design/styles';

/** The work areas, drawn as tracks of the editor's timeline: tool, text, colour and where its clip starts. */
const TRACKS = [
  { tool: 'TypeScript', key: 'engine', label: TRACK_FILL.cyan, clip: `${CLIP_TINT.cyan} border-cyan`, start: '' },
  { tool: 'React', key: 'studio', label: TRACK_FILL.amber, clip: `${CLIP_TINT.amber} border-amber`, start: 'sm:ms-[8%]' },
  { tool: 'Next.js', key: 'web', label: TRACK_FILL.crimson, clip: `${CLIP_TINT.crimson} border-crimson`, start: 'sm:ms-[16%]' },
  { tool: 'Kotlin', key: 'android', label: TRACK_FILL.green, clip: `${CLIP_TINT.green} border-green`, start: 'sm:ms-[24%]' },
  { tool: 'CSS', key: 'design', label: 'bg-raised text-fg', clip: 'bg-raised border-line-strong', start: 'sm:ms-[32%]' },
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

  const actions = (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <a href={contact('linkedin.com')} target="_blank" rel="noreferrer" className={ctaClass}>{t('linkedin')}</a>
      <a href={contact('x.com')} target="_blank" rel="noreferrer" className={`border-line-strong text-fg hover:bg-raised inline-flex h-12 items-center rounded-full border px-8 text-base font-bold ${focusRing}`}>{t('x')}</a>
    </div>
  );

  return (
    <div data-theme="light" className="bg-canvas text-fg">
      <main className="mx-auto flex w-full max-w-6xl flex-col border-x border-[var(--site-line)] *:border-b *:border-[var(--site-line)] [&>*:last-child]:border-b-0">
        <section className="section-screen flex flex-col items-center gap-8 px-4 py-24 text-center sm:px-8">
          <h1 className="headline text-fg max-w-4xl text-5xl leading-[1.15] font-bold sm:text-7xl">{t('title')}</h1>
          <p className="text-fg/55 max-w-xl text-base leading-relaxed text-balance sm:text-lg">{t('lead')}</p>
          {actions}
        </section>

        <section className="flex flex-col gap-10 px-4 py-24 sm:px-8">
          <h2 className="headline text-fg text-center text-3xl font-bold sm:text-5xl">{t('areasTitle')}</h2>
          <ul className="bg-canvas flex flex-col overflow-hidden rounded-lg border border-[var(--site-line)]">
            {TRACKS.map(({ tool, key, label, clip, start }) => (
              <li key={key} className="flex items-stretch border-b border-[var(--site-line)] last:border-b-0">
                <bdi dir="ltr" className={`flex w-24 shrink-0 items-center justify-center text-xs font-semibold sm:w-36 sm:text-sm ${label}`}>{tool}</bdi>
                <div className="min-w-0 flex-1 p-2">
                  <p className={`text-fg rounded-sm border px-3 py-3 text-sm leading-relaxed sm:w-[68%] sm:px-4 ${clip} ${start}`}>{t(key)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col *:border-[var(--site-line)]">
          <h2 className="headline text-fg border-b px-4 py-16 text-center text-3xl font-bold sm:px-8 sm:text-5xl">{t('lookTitle')}</h2>
          <ul className="grid divide-y divide-[var(--site-line)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {(['look1', 'look2', 'look3'] as const).map((key) => (
              <li key={key} className="text-fg px-4 py-12 text-lg leading-relaxed font-semibold text-balance sm:px-8 sm:py-16">{t(key)}</li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col *:border-[var(--site-line)]">
          <h2 className="headline text-fg border-b px-4 py-16 text-center text-3xl font-bold sm:px-8 sm:text-5xl">{t('joinTitle')}</h2>
          <ol className="grid divide-y divide-[var(--site-line)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {(['join1', 'join2', 'join3'] as const).map((key, i) => (
              <li key={key} className="flex flex-col gap-4 px-4 py-12 sm:px-8 sm:py-16">
                <span aria-hidden className="headline text-fg text-6xl font-bold">{i + 1}</span>
                <p className="text-fg/70 leading-relaxed">{t(key)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col items-center gap-8 px-4 py-32 text-center sm:px-8">
          <h2 className="headline text-fg max-w-3xl text-3xl font-bold sm:text-5xl">{t('closing')}</h2>
          {actions}
          <p className="text-fg-subtle text-xs">{t('terms')}</p>
        </section>
      </main>
    </div>
  );
}

import { StructuredData } from '@/app/_components/StructuredData';
import { STUDIO_URL } from '@/lib/config';
import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { routing } from '@/i18n/routing';
import { Reveal } from '@/app/_components/Reveal';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}`]));
  return { alternates: { canonical: `/${locale}`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}` } } };
}

export default function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = useTranslations('home');

  const button = 'inline-flex h-12 items-center rounded-full bg-white px-8 text-sm font-semibold text-black';
  // A drawing of the timeline in the brand's colours: lane widths are percentages of the editor.
  const lanes = [
    ['bg-amber', 'ms-[12%] w-[34%]'],
    ['bg-crimson', 'ms-[40%] w-[28%]'],
    ['bg-cyan', 'w-[82%]'],
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-28 px-5 pt-16 pb-28 sm:px-8 sm:pt-24">
      <StructuredData locale={locale} description={t('tagline')} />

      <section className="flex flex-col items-center gap-7 text-center">
        <Reveal>
          <h1 className="headline text-fg max-w-3xl text-5xl leading-[1.15] font-semibold sm:text-7xl">{t('headline')}</h1>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="text-fg-muted max-w-xl text-lg leading-relaxed">{t('sub')}</p>
        </Reveal>
        <Reveal delay={0.16}>
          <a href={STUDIO_URL} className={button}>{t('openStudio')}</a>
        </Reveal>
      </section>

      <div aria-hidden dir="ltr" className="flex flex-col gap-3 rounded-3xl border border-[var(--site-line)] bg-[var(--site-raised)] p-4 sm:p-8">
        <div className="bg-black/40 mx-auto aspect-video w-full max-w-lg rounded-2xl" />
        {lanes.map(([color, place]) => (
          <div key={color} className="h-9 rounded-lg bg-white/[0.04]">
            <div className={`${color} ${place} h-full rounded-lg opacity-80`} />
          </div>
        ))}
      </div>

      <section className="grid gap-x-10 gap-y-12 sm:grid-cols-3">
        {(['edit', 'export', 'private'] as const).map((key) => (
          <div key={key} className="flex flex-col gap-3 border-t border-[var(--site-line)] pt-6">
            <h2 className="headline text-fg text-2xl font-semibold">{t(`${key}Title`)}</h2>
            <p className="text-fg-muted leading-relaxed">{t(`${key}Body`)}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col items-center gap-6 rounded-3xl bg-[var(--site-raised)] px-6 py-16 text-center">
        <h2 className="headline text-fg text-3xl font-semibold sm:text-4xl">{t('closing')}</h2>
        <a href={STUDIO_URL} className={button}>{t('openStudio')}</a>
      </section>
    </main>
  );
}

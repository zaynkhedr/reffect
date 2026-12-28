import { StructuredData } from '@/app/_components/StructuredData';
import { STUDIO_URL } from '@/lib/config';
import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { routing } from '@/i18n/routing';
import { Reveal } from '@/app/_components/Reveal';
import { ToolStack } from '@/app/_components/ToolStack';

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

  const button = 'inline-flex h-8 items-center rounded-full bg-white px-6 text-xs font-semibold text-black';
  // A drawing of the timeline, in greys: lane widths are percentages of the editor.
  const lanes = [
    ['bg-white/40', 'ms-[12%] w-[34%]'],
    ['bg-white/25', 'ms-[40%] w-[28%]'],
    ['bg-white/60', 'w-[82%]'],
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col border-x border-[var(--site-line)] *:border-b *:border-[var(--site-line)]">
      <StructuredData locale={locale} description={t('tagline')} />

      <section className="section-screen flex flex-col items-center gap-6 px-4 py-24 text-center sm:px-8">
        <Reveal>
          <ToolStack />
        </Reveal>
        <Reveal>
          <h1 className="headline text-fg max-w-3xl text-5xl leading-[1.15] font-semibold sm:text-6xl">{t('headline')}</h1>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="max-w-xl text-base leading-relaxed font-light text-white/55 sm:text-lg">{t('sub')}</p>
        </Reveal>
        <Reveal delay={0.16}>
          <a href={STUDIO_URL} className={button}>{t('openStudio')}</a>
        </Reveal>
      </section>

      <div aria-hidden dir="ltr" className="section-screen flex flex-col gap-3 bg-[var(--site-raised)] px-4 py-12 sm:px-8">
        <div className="bg-white/[0.02] mx-auto aspect-video w-full max-w-lg rounded-lg" />
        {lanes.map(([color, place]) => (
          <div key={color} className="h-8 rounded-md bg-white/[0.04]">
            <div className={`${color} ${place} h-full rounded-md`} />
          </div>
        ))}
      </div>

      <section className="section-screen grid divide-y divide-[var(--site-line)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {(['edit', 'export', 'private'] as const).map((key) => (
          <div key={key} className="flex flex-col justify-center gap-3 px-4 py-12 sm:px-8">
            <h2 className="text-fg text-base font-semibold">{t(`${key}Title`)}</h2>
            <p className="text-sm leading-relaxed text-white/55">{t(`${key}Body`)}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col section-screen items-center gap-8 px-4 py-24 text-center sm:px-8">
        <h2 className="text-fg text-3xl font-semibold sm:text-4xl">{t('closing')}</h2>
        <a href={STUDIO_URL} className={button}>{t('openStudio')}</a>
      </section>
    </main>
  );
}

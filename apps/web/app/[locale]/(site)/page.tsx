import { StructuredData } from '@/app/_components/StructuredData';
import { STUDIO_URL } from '@/lib/config';
import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { routing } from '@/i18n/routing';
import { Logo } from '@/app/_components/Logo';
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

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-3xl flex-col items-center justify-center gap-6 px-6 text-center">
      <StructuredData locale={locale} description={t('tagline')} />
      <Reveal>
        <h1>
          <Logo size="xl" wordmark />
        </h1>
      </Reveal>
      <Reveal delay={0.08}>
        <p className="text-fg-muted text-lg">{t('tagline')}</p>
      </Reveal>
      <Reveal delay={0.16}>
        <a href={STUDIO_URL} className="inline-flex h-12 items-center rounded-full bg-white px-8 text-sm font-semibold text-black">{t('openStudio')}</a>
      </Reveal>
    </main>
  );
}

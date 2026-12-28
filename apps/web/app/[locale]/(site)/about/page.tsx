import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { StructuredData } from '@/app/_components/StructuredData';
import { routing } from '@/i18n/routing';
import { FOUNDER } from '@/lib/config';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `/${l}/about`]));
  return { alternates: { canonical: `/${locale}/about`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/about` } } };
}

export default function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = useTranslations('about');
  const home = useTranslations('home');

  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-2xl flex-col gap-8 px-6 py-12">
      <StructuredData locale={locale} description={home('tagline')} />
      <header className="flex flex-col gap-3">
        <h1 className="text-fg text-3xl font-semibold">{t('title')}</h1>
        <p className="text-fg-muted leading-relaxed">{t('product')}</p>
      </header>
      <section className="flex flex-col gap-3">
        <h2 className="text-fg text-lg font-semibold">{t('founderTitle')}</h2>
        <p className="text-fg"><bdi dir="ltr">{FOUNDER.name}</bdi></p>
        <p className="text-fg-muted leading-relaxed">{t('founder')}</p>
        <ul className="flex flex-wrap gap-4 text-sm">
          {FOUNDER.links.map((url) => (
            <li key={url}>
              <a href={url} target="_blank" rel="me noreferrer" className="text-fg-muted hover:text-fg underline">
                {new URL(url).hostname.replace('www.', '')}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

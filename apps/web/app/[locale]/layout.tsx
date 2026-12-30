import { LocaleCookie } from '@/app/_components/LocaleCookie';
import { FOUNDER, SITE_URL } from '@/lib/config';
import type { Metadata, Viewport } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { direction, routing } from '@/i18n/routing';
import { ScriptFonts } from '../_components/ScriptFonts';
import { MotionProvider } from '../_components/MotionProvider';
import { themeScript } from '@reffect/design/theme';
import { SpeedInsights } from '@vercel/speed-insights/next';
import '../globals.css';

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    metadataBase: new URL(SITE_URL),
    authors: [{ name: FOUNDER.name }],
    creator: FOUNDER.name,
    title: t('title'),
    description: t('description'),
    openGraph: { title: t('title'), description: t('description'), siteName: 'Reffect', type: 'website', locale },
    verification: {
      google: 'OIALZ71xxyeeEAwuwz6hqLx0Jd8s8PksND9REJUWzdE',
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#08060A',
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale} dir={direction(locale)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <NextIntlClientProvider>
          <LocaleCookie />
          <ScriptFonts />
          <MotionProvider>
            {children}
          </MotionProvider>
        </NextIntlClientProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}

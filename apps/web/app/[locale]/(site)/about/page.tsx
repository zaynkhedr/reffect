import { hasLocale, useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { StructuredData } from '@/app/_components/StructuredData';
import { emphasize, TextPage, TextSection } from '@/app/_components/TextPage';
import { routing } from '@/i18n/routing';
import { focusRing } from '@reffect/design/styles';
import { FOUNDER } from '@/lib/config';

const SITES: Record<string, string> = {
  'producthunt.com': 'Product Hunt',
  'x.com': 'X',
  'linkedin.com': 'LinkedIn',
  'facebook.com': 'Facebook',
  'youtube.com': 'YouTube',
  'crunchbase.com': 'Crunchbase',
};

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
    <TextPage title={t('title')} lead={<p>{emphasize(t('product'))}</p>}>
      <StructuredData locale={locale} description={home('tagline')} />
      <TextSection title={t('founderTitle')}>
        <p className="text-fg text-xl font-bold"><bdi dir="ltr">{FOUNDER.name}</bdi></p>
        <p>{emphasize(t('founder'))}</p>
        <ul className="flex flex-wrap gap-2 text-sm">
          {FOUNDER.links.map((url) => {
            const host = new URL(url).hostname.replace('www.', '');
            return (
              <li key={url}>
                <a href={url} target="_blank" rel="me noreferrer" className={`border-line text-fg-muted hover:text-fg hover:bg-panel inline-flex h-8 items-center rounded-full border px-3 ${focusRing}`}>
                  <bdi dir="ltr">{SITES[host] ?? host}</bdi>
                </a>
              </li>
            );
          })}
        </ul>
      </TextSection>
    </TextPage>
  );
}

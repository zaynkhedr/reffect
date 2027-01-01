import { hasLocale, useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { StructuredData } from '@/app/_components/StructuredData';
import { emphasize, TextPage, TextSection } from '@/app/_components/TextPage';
import { routing } from '@/i18n/routing';
import { focusRing } from '@reffect/design/styles';
import { FOUNDER } from '@/lib/config';
import { localized, TEAM } from '@/lib/team';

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
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'about' });
  // Search results and link previews name the founder, with the photo.
  const title = `${t('title')} | ${FOUNDER.name}`;
  const description = `${localized(FOUNDER.bio, locale).replace('{name}', FOUNDER.name)} ${t('product')}`;
  const image = { url: FOUNDER.photo, width: 1024, height: 1024, alt: FOUNDER.name };
  return {
    title,
    description,
    alternates: { canonical: `/${locale}/about`, languages: { ...languages, 'x-default': `/${routing.defaultLocale}/about` } },
    openGraph: { title, description, url: `/${locale}/about`, siteName: 'Reffect', locale, type: 'profile', images: [image] },
    twitter: { card: 'summary', title, description, images: [image] },
  };
}

export default function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = useTranslations('about');
  const home = useTranslations('home');

  return (
    <TextPage title={t('title')} lead={<p>{emphasize(t('product'))}</p>}>
      <StructuredData locale={locale} description={home('tagline')} profile />
      {TEAM.map((member) => (
        <TextSection key={member.id} title={localized(member.role, locale)}>
          {/* A window-like frame: even padding, a hairline stroke and concentric corners. */}
          <div className="border-line w-full max-w-72 rounded-xl border p-2">
            {member.photo && <Image src={member.photo} alt={member.name} width={1024} height={1024} sizes="(min-width: 640px) 17rem, 100vw" className="aspect-square w-full rounded-lg object-cover" />}
          </div>
          <h3 className="headline text-fg text-2xl font-bold"><bdi dir="ltr">{member.name}</bdi></h3>
          <p>{emphasize(localized(member.bio, locale).replace('{name}', member.name))}</p>
          <ul className="flex flex-wrap gap-2 text-sm">
            {member.links.map((url) => {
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
      ))}
    </TextPage>
  );
}

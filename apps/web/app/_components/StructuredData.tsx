import { BRAND_ALIASES, FOUNDER, SITE_URL } from '@/lib/config';
import { localized } from '@/lib/team';

/** schema.org description of the product and who made it. */
export function StructuredData({ locale, description, profile = false }: { locale: string; description: string; profile?: boolean }) {
  const about = `${SITE_URL}/${locale}/about`;
  const organization = { '@id': `${SITE_URL}/#organization` };
  const founder = {
    '@type': 'Person',
    '@id': `${SITE_URL}/#founder`,
    name: FOUNDER.name,
    alternateName: FOUNDER.handle,
    url: about,
    image: `${SITE_URL}${FOUNDER.photo}`,
    jobTitle: localized(FOUNDER.role, locale),
    description: localized(FOUNDER.bio, locale).replace('{name}', FOUNDER.name),
    worksFor: organization,
    ...(FOUNDER.links.length && { sameAs: FOUNDER.links }),
  };
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: 'Diamotion', alternateName: BRAND_ALIASES, url: SITE_URL, logo: `${SITE_URL}/brand/diamotion-organization.png`, founder },
      { '@type': 'SoftwareApplication', name: 'Diamotion', alternateName: BRAND_ALIASES, applicationCategory: 'MultimediaApplication', operatingSystem: 'Web', url: `${SITE_URL}/${locale}`, image: `${SITE_URL}/icon.svg`, offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, description, inLanguage: locale, author: { '@id': founder['@id'] }, publisher: organization },
      // The About page is the founder's profile.
      ...(profile ? [{ '@type': 'ProfilePage', '@id': `${about}#profile`, url: about, inLanguage: locale, mainEntity: { '@id': founder['@id'] } }] : []),
    ],
  };
  // "<" is escaped so no text can close the script element.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

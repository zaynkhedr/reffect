import { FOUNDER, SITE_URL } from '@/lib/config';

/** schema.org description of the product and who made it. */
export function StructuredData({ locale, description }: { locale: string; description: string }) {
  const founder = { '@type': 'Person', '@id': `${SITE_URL}/#founder`, name: FOUNDER.name, alternateName: FOUNDER.handle, ...(FOUNDER.links.length && { sameAs: FOUNDER.links }) };
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: 'Reffect', url: SITE_URL, logo: `${SITE_URL}/icon.svg`, founder },
      { '@type': 'SoftwareApplication', name: 'Reffect', applicationCategory: 'MultimediaApplication', operatingSystem: 'Web', url: `${SITE_URL}/${locale}`, image: `${SITE_URL}/icon.svg`, offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, description, inLanguage: locale, author: { '@id': founder['@id'] }, publisher: { '@id': `${SITE_URL}/#organization` } },
    ],
  };
  // "<" is escaped so no text can close the script element.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

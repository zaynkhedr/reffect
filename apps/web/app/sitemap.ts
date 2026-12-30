import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { FOUNDER, SITE_URL } from '@/lib/config';

export default function sitemap(): MetadataRoute.Sitemap {
  // One entry per page and language, each naming all its translations.
  const pages = ['', '/about', '/changelog', '/developers', '/support', '/terms', '/privacy'].flatMap((path) => {
    const languages: Record<string, string> = Object.fromEntries(routing.locales.map((l) => [l, `${SITE_URL}/${l}${path}`]));
    languages['x-default'] = `${SITE_URL}/${routing.defaultLocale}${path}`;
    return routing.locales.map((l) => ({ url: `${SITE_URL}/${l}${path}`, alternates: { languages }, priority: path ? 0.3 : 1, ...(path === '/about' && { images: [`${SITE_URL}${FOUNDER.photo}`] }) }));
  });
  // The studio has one address; it picks its language itself.
  return [...pages, { url: `${SITE_URL}/studio`, priority: 0.8 }];
}

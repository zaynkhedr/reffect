// Where the editor lives. Override per environment with NEXT_PUBLIC_STUDIO_URL.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
/** No accounts yet: set NEXT_PUBLIC_ACCOUNTS=on (web and studio) when there are. */
export const ACCOUNTS = process.env.NEXT_PUBLIC_ACCOUNTS === 'on';
/** Shown in the footer and told to search engines. Add your profile addresses to `links`. */
export const FOUNDER = { name: 'Zayn', handle: '@zaynkhedr', links: [] as string[] };
export const STUDIO_URL = process.env.NEXT_PUBLIC_STUDIO_URL ?? '/studio';

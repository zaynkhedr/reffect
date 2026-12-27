// Where the editor lives. Override per environment with NEXT_PUBLIC_STUDIO_URL.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
export const GITHUB_URL = 'https://github.com/zaynkhedr/reffect-feedback';
/** No accounts yet: set NEXT_PUBLIC_ACCOUNTS=on (web and studio) when there are. */
export const ACCOUNTS = process.env.NEXT_PUBLIC_ACCOUNTS === 'on';
export const STUDIO_URL = process.env.NEXT_PUBLIC_STUDIO_URL ?? '/studio';

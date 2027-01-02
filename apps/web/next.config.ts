import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

// The studio is its own deployment; this site serves it under /studio, so both share one origin.
const studio = process.env.STUDIO_ORIGIN ?? 'http://localhost:3001';

const config: NextConfig = {
  rewrites: async () => [
    { source: '/studio', destination: `${studio}/studio` },
    { source: '/studio/:path*', destination: `${studio}/studio/:path*` },
  ],
  // Links from when the studio sat at the root.
  redirects: async () => [
    { source: '/project/:id', destination: '/studio/project/:id', permanent: true },
    // No accounts yet: the sign-up and sign-in pages lead home.
    ...(process.env.NEXT_PUBLIC_ACCOUNTS === 'on'
      ? []
      : ['signin', 'signup'].map((page) => ({ source: `/:locale/${page}`, destination: '/:locale', permanent: false }))),
  ],
  // The design package ships TypeScript source, so Next must compile it.
  transpilePackages: ['@diamotion/design'],
  // Hide the Next.js development indicator badge.
  devIndicators: false,
  // Allow cross-origin asset loading during local/tunnel previews.
  allowedDevOrigins: ['*.trycloudflare.com', '192.168.1.*'],
  // The root layout lives in the dynamic [locale] segment, so unmatched URLs use global-not-found.
  experimental: { globalNotFound: true },
};

export default withNextIntl(config);
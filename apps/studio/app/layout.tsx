import { themeScript } from '@diamotion/design/theme';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { localeScript } from './_lib/locale-script';
import './globals.css';

export const metadata: Metadata = {
  title: 'Diamotion Studio',
  description: 'Professional video editing for creators.',
};

export const viewport: Viewport = {
  themeColor: '#08060A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* Before the first paint: the saved choice (shared with the site), or else the system's. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Also before the first paint: the direction, so that loading screens are not mirrored. */}
        <script dangerouslySetInnerHTML={{ __html: localeScript }} />
        {children}
        <Analytics />
      </body>
    </html>
  );
}

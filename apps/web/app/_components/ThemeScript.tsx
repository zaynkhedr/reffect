'use client';

import { themeScript } from '@diamotion/design/theme';

/**
 * Applies the theme before the first paint. The server sends a script the browser runs; React renders it again on
 * the client when the language changes, where it must be inert, or React warns that scripts there never run.
 */
export function ThemeScript() {
  return <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />;
}

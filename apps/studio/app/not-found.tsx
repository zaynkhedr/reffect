import type { Metadata } from 'next';
import { NotFoundView } from './_components/NotFoundView';

export const metadata: Metadata = { title: 'Not found · Diamotion Studio' };

/** Any address the studio does not have (a mistyped link, a removed page). */
export default function NotFound() {
  return <NotFoundView />;
}

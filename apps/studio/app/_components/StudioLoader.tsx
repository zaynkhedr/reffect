'use client';

import dynamic from 'next/dynamic';
import { StudioSkeleton } from './Skeleton';

// The studio needs browser APIs (WebCodecs, Canvas, File), so it never renders on the server.
const Studio = dynamic(() => import('./Studio'), { ssr: false, loading: () => <StudioSkeleton /> });

export function StudioLoader({ projectId }: { projectId: string }) {
  return <Studio projectId={projectId} />;
}

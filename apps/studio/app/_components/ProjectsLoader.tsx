'use client';

import dynamic from 'next/dynamic';
import { ProjectsSkeleton } from './Skeleton';

// IndexedDB and the browser's storage only exist in the browser.
const ProjectsPage = dynamic(() => import('./ProjectsPage'), { ssr: false, loading: () => <ProjectsSkeleton /> });

export function ProjectsLoader() {
  return <ProjectsPage />;
}

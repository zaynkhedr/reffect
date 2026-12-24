import { StudioLoader } from '../../_components/StudioLoader';

// A project lives only in its owner's browser: nothing here for a search engine.
export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudioLoader projectId={id} />;
}

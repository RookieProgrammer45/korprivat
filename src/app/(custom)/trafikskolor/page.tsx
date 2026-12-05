import type { Metadata } from 'next';
import { MappedPlaceView, mappedPlaceMetadata } from '@/components/custom/mapped-place-page';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return mappedPlaceMetadata('schools');
}

export default function Page() {
  return <MappedPlaceView catalogueId="schools" />;
}

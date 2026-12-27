import type { Metadata } from 'next';
import { MappedPlaceView, mappedPlaceMetadata } from '@/components/custom/mapped-place-page';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ country: string; city: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const resolved = await params;
  const { page } = await searchParams;
  return mappedPlaceMetadata('inspection', resolved.country, resolved.city, page);
}

export default async function Page({ params, searchParams }: Props) {
  const resolved = await params;
  const { page } = await searchParams;
  return (
    <MappedPlaceView
      catalogueId="inspection"
      country={resolved.country}
      citySlug={resolved.city}
      page={page}
    />
  );
}

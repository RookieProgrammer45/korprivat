import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { ParkingCatalogue } from '@/components/custom/parking-catalogue';
import { orderCatalogue } from '@/lib/discovery/catalogue-rank-store';
import { listParking, parkingCities, parkingCountries } from '@/lib/discovery/parking';
import { pricedPlaceMetadata } from '@/lib/seo/priced-place-meta';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ country: string; city: string }> };

function placeOf(country: string, city: string): { code: string; city: string } | null {
  const code = country.toUpperCase();
  if (!parkingCountries().includes(code)) return null;
  const slug = city.toLowerCase();
  if (!parkingCities(code).includes(slug)) return null;
  return { code, city: slug };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country, city } = await params;
  const place = placeOf(country, city);
  if (!place) return { title: 'Not found', robots: { index: false, follow: false } };
  const catalogue = (await getTranslations('parkingPage'))('title');
  const rows = listParking({ country: place.code, city: place.city });
  return pricedPlaceMetadata({
    catalogue,
    path: `/parkering/${place.code.toLowerCase()}/${place.city}`,
    country: place.code,
    city: place.city,
    count: rows.length,
  });
}

export default async function ParkingCityPage({ params }: Props) {
  const { country, city } = await params;
  const place = placeOf(country, city);
  if (!place) notFound();
  const filters = { country: place.code, city: place.city };
  const rows = await orderCatalogue('parking', listParking(filters), (row) => ({
    id: row.id,
    currency: row.currency,
    amount: row.amount,
    country: row.country,
    checkedAt: row.checkedAt,
  }));
  return (
    <ParkingCatalogue
      filters={filters}
      rows={rows}
      countries={parkingCountries()}
      cities={parkingCities(place.code)}
    />
  );
}

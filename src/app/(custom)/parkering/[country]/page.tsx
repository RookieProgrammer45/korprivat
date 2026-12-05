import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { ParkingCatalogue } from '@/components/custom/parking-catalogue';
import { orderCatalogue } from '@/lib/discovery/catalogue-rank-store';
import { listParking, parkingCities, parkingCountries } from '@/lib/discovery/parking';
import { pricedPlaceMetadata } from '@/lib/seo/priced-place-meta';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ country: string }> };

function countryCode(raw: string): string | null {
  const code = raw.toUpperCase();
  return parkingCountries().includes(code) ? code : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = countryCode((await params).country);
  if (!code) return { title: 'Not found', robots: { index: false, follow: false } };
  const catalogue = (await getTranslations('parkingPage'))('title');
  return pricedPlaceMetadata({
    catalogue,
    path: `/parkering/${code.toLowerCase()}`,
    country: code,
  });
}

export default async function ParkingCountryPage({ params }: Props) {
  const code = countryCode((await params).country);
  if (!code) notFound();
  const filters = { country: code, city: null };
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
      cities={parkingCities(code)}
    />
  );
}

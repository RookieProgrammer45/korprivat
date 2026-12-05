import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { LeasingCatalogue } from '@/components/custom/leasing-catalogue';
import { orderCatalogue } from '@/lib/discovery/catalogue-rank-store';
import { leaseCountries, listLeases, type PublishedLease } from '@/lib/discovery/leasing';
import { placeSlug } from '@/lib/seo/mapped-places';
import { pricedPlaceMetadata } from '@/lib/seo/priced-place-meta';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ country: string; place: string }> };

function rowsFor(country: string, place: string): { code: string; rows: PublishedLease[] } | null {
  const code = country.toUpperCase();
  if (!leaseCountries().includes(code)) return null;
  const rows = listLeases({ country: code }).filter((row) => placeSlug(row.place) === place);
  if (rows.length === 0) return null;
  return { code, rows };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country, place } = await params;
  const found = rowsFor(country, place);
  if (!found) return { title: 'Not found', robots: { index: false, follow: false } };
  const catalogue = (await getTranslations('leasingPage'))('title');
  return pricedPlaceMetadata({
    catalogue,
    path: `/privatleasing/${found.code.toLowerCase()}/${place}`,
    country: found.code,
    city: found.rows[0]?.place ?? place,
    count: found.rows.length,
  });
}

export default async function LeasingPlacePage({ params }: Props) {
  const { country, place } = await params;
  const found = rowsFor(country, place);
  if (!found) notFound();
  const rows = await orderCatalogue('lease', found.rows, (row) => ({
    id: row.id,
    currency: row.currency,
    amount: row.amount,
    country: row.country,
    checkedAt: null,
  }));
  return (
    <LeasingCatalogue filters={{ country: found.code }} rows={rows} countries={leaseCountries()} />
  );
}

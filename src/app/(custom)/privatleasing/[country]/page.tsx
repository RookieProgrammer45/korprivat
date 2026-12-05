import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { LeasingCatalogue } from '@/components/custom/leasing-catalogue';
import { orderCatalogue } from '@/lib/discovery/catalogue-rank-store';
import { leaseCountries, listLeases } from '@/lib/discovery/leasing';
import { pricedPlaceMetadata } from '@/lib/seo/priced-place-meta';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ country: string }> };

function countryCode(raw: string): string | null {
  const code = raw.toUpperCase();
  return leaseCountries().includes(code) ? code : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = countryCode((await params).country);
  if (!code) return { title: 'Not found', robots: { index: false, follow: false } };
  const catalogue = (await getTranslations('leasingPage'))('title');
  return pricedPlaceMetadata({
    catalogue,
    path: `/privatleasing/${code.toLowerCase()}`,
    country: code,
  });
}

export default async function LeasingCountryPage({ params }: Props) {
  const code = countryCode((await params).country);
  if (!code) notFound();
  const filters = { country: code };
  const rows = await orderCatalogue('lease', listLeases(filters), (row) => ({
    id: row.id,
    currency: row.currency,
    amount: row.amount,
    country: row.country,
    checkedAt: null,
  }));
  return <LeasingCatalogue filters={filters} rows={rows} countries={leaseCountries()} />;
}

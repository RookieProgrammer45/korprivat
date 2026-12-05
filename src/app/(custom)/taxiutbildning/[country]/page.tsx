import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { MappedBusinesses } from '@/components/custom/mapped-businesses';
import { TaxiCatalogue } from '@/components/custom/taxi-catalogue';
import { orderCatalogue } from '@/lib/discovery/catalogue-rank-store';
import {
  listTaxiTraining,
  taxiCountries,
  taxiFiltersFromSearch,
} from '@/lib/discovery/taxi-training';
import { pricedPlaceMetadata } from '@/lib/seo/priced-place-meta';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ country: string }>;
  searchParams: Promise<{ kind?: string }>;
};

function countryCode(raw: string): string | null {
  const code = raw.toUpperCase();
  return taxiCountries().includes(code) ? code : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = countryCode((await params).country);
  if (!code) return { title: 'Not found', robots: { index: false, follow: false } };
  const catalogue = (await getTranslations('taxiPage'))('title');
  return pricedPlaceMetadata({
    catalogue,
    path: `/taxiutbildning/${code.toLowerCase()}`,
    country: code,
  });
}

export default async function TaxiCountryPage({ params, searchParams }: Props) {
  const code = countryCode((await params).country);
  if (!code) notFound();
  const query = await searchParams;
  const filters = taxiFiltersFromSearch({ country: code, kind: query.kind });
  const rows = await orderCatalogue('taxi', listTaxiTraining(filters), (row) => ({
    id: row.id,
    currency: row.currency,
    amount: row.amount,
    country: row.country,
    checkedAt: null,
  }));
  return (
    <>
      <TaxiCatalogue filters={filters} rows={rows} countries={taxiCountries()} />
      <div className="container-page">
        <MappedBusinesses folder="taxi-schools" path="/taxiutbildning" searchParams={query} />
      </div>
    </>
  );
}

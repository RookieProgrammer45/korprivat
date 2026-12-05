import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { MappedBusinesses } from '@/components/custom/mapped-businesses';
import { TaxiCatalogue } from '@/components/custom/taxi-catalogue';
import { orderCatalogue } from '@/lib/discovery/catalogue-rank-store';
import {
  listTaxiTraining,
  type PublishedTaxiTraining,
  taxiCountries,
  taxiFiltersFromSearch,
} from '@/lib/discovery/taxi-training';
import { placeSlug } from '@/lib/seo/mapped-places';
import { pricedPlaceMetadata } from '@/lib/seo/priced-place-meta';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ country: string; place: string }>;
  searchParams: Promise<{ kind?: string }>;
};

function rowsFor(
  country: string,
  place: string,
  kind: string | undefined,
): { code: string; rows: PublishedTaxiTraining[]; kind: 'course' | 'exam' } | null {
  const code = country.toUpperCase();
  if (!taxiCountries().includes(code)) return null;
  const filters = taxiFiltersFromSearch({ country: code, kind });
  const rows = listTaxiTraining(filters).filter((row) => placeSlug(row.place) === place);
  const known = listTaxiTraining({ country: code, kind: 'course' })
    .concat(listTaxiTraining({ country: code, kind: 'exam' }))
    .some((row) => placeSlug(row.place) === place);
  if (!known) return null;
  return { code, rows, kind: filters.kind };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country, place } = await params;
  const found = rowsFor(country, place, 'course');
  if (!found) return { title: 'Not found', robots: { index: false, follow: false } };
  const catalogue = (await getTranslations('taxiPage'))('title');
  const listed = listTaxiTraining({ country: found.code, kind: 'course' }).concat(
    listTaxiTraining({ country: found.code, kind: 'exam' }),
  );
  const here = listed.filter((row) => placeSlug(row.place) === place);
  return pricedPlaceMetadata({
    catalogue,
    path: `/taxiutbildning/${found.code.toLowerCase()}/${place}`,
    country: found.code,
    city: here[0]?.place ?? place,
    count: here.length,
  });
}

export default async function TaxiPlacePage({ params, searchParams }: Props) {
  const { country, place } = await params;
  const query = await searchParams;
  const found = rowsFor(country, place, query.kind);
  if (!found) notFound();
  const rows = await orderCatalogue('taxi', found.rows, (row) => ({
    id: row.id,
    currency: row.currency,
    amount: row.amount,
    country: row.country,
    checkedAt: null,
  }));
  return (
    <>
      <TaxiCatalogue
        filters={{ country: found.code, kind: found.kind }}
        rows={rows}
        countries={taxiCountries()}
      />
      <div className="container-page">
        <MappedBusinesses folder="taxi-schools" path="/taxiutbildning" searchParams={query} />
      </div>
    </>
  );
}

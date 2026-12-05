import { getTranslations } from 'next-intl/server';
import { MappedCountryLinks } from '@/components/custom/mapped-place-page';
import { WorkshopCatalogue } from '@/components/custom/workshop-catalogue';
import { mappedCountries, mappedInCountry } from '@/lib/discovery/mapped-directory-store';
import {
  pageOfWorkshops,
  workshopCities,
  workshopFiltersFromSearch,
  workshopsForCity,
} from '@/lib/discovery/workshops';
import { catalogueByFolder } from '@/lib/seo/mapped-places';

const TITLES = {
  'car-dealers': 'titleDealers',
  'parts-shops': 'titleParts',
  'tire-shops': 'titleTires',
  'inspection-stations': 'titleInspection',
  'driving-schools': 'titleSchools',
  'taxi-schools': 'titleTaxi',
} as const;

export async function MappedBusinesses({
  folder,
  path,
  searchParams,
}: {
  folder: keyof typeof TITLES;
  path: string;
  searchParams: object;
}) {
  const countries = mappedCountries(folder);
  if (countries.length === 0) return null;
  const params: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(searchParams)) {
    if (typeof value === 'string') params[key] = value;
  }
  const t = await getTranslations('mappedDirectory');
  const filters = workshopFiltersFromSearch(
    {
      country: params.mapCountry,
      city: params.mapCity,
      page: params.mapPage,
    },
    countries,
    { fallback: 'none' },
  );
  const inCountry = filters.country ? mappedInCountry(folder, filters.country) : [];
  const cities = workshopCities(inCountry);
  const matched = workshopsForCity(inCountry, filters.city);
  const page = pageOfWorkshops(matched, filters.page);
  const catalogue = catalogueByFolder(folder);
  return (
    <WorkshopCatalogue
      embedded
      path={path}
      title={t(TITLES[folder])}
      regionLinks={
        catalogue && !filters.country ? (
          <MappedCountryLinks catalogueId={catalogue.id} />
        ) : undefined
      }
      preserve={params}
      filters={filters}
      countries={countries}
      cities={cities}
      unknown={inCountry.some((row) => row.city.length === 0)}
      rows={page.rows}
      total={page.total}
      pages={page.pages}
    />
  );
}

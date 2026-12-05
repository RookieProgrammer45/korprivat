import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { MappedCountryLinks } from '@/components/custom/mapped-place-page';
import { WorkshopCatalogue } from '@/components/custom/workshop-catalogue';
import { workshopCountries, workshopsInCountry } from '@/lib/discovery/workshop-store';
import {
  pageOfWorkshops,
  workshopCities,
  workshopFiltersFromSearch,
  workshopsForCity,
} from '@/lib/discovery/workshops';
import { absoluteUrl, publicAlternatesFor } from '@/lib/seo/alternates';
import { localePath } from '@/lib/seo/locale-path';
import { citiesFromRows, mappedPlaceRedirect } from '@/lib/seo/mapped-places';
import { siteName } from '@/lib/site';

export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<{ country?: string; city?: string; page?: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('workshopPage.meta');
  const title = t('title');
  const description = t('description');
  const locale = await getLocale();
  return {
    title,
    description,
    alternates: await publicAlternatesFor('/verkstad'),
    openGraph: {
      type: 'website',
      siteName,
      title: `${title} · ${siteName}`,
      description,
      url: absoluteUrl(localePath(locale, '/verkstad')),
    },
  };
}

export default async function WorkshopPage({ searchParams }: Props) {
  const params = await searchParams;
  const countries = workshopCountries();
  const requested = params.country?.trim().toUpperCase() ?? '';
  if (requested && countries.includes(requested)) {
    const locale = await getLocale();
    const target = mappedPlaceRedirect(
      '/verkstad',
      requested,
      params.city,
      citiesFromRows(workshopsInCountry(requested)),
    );
    if (target) {
      const page = Number(params.page);
      const suffix = Number.isInteger(page) && page > 1 ? `?page=${page}` : '';
      permanentRedirect(localePath(locale, `${target}${suffix}`));
    }
  }
  const filters = workshopFiltersFromSearch(params, countries, { fallback: 'none' });
  const inCountry = filters.country ? workshopsInCountry(filters.country) : [];
  const cities = workshopCities(inCountry);
  const matched = workshopsForCity(inCountry, filters.city);
  const page = pageOfWorkshops(matched, filters.page);
  const unknown = inCountry.some((row) => row.city.length === 0);
  return (
    <WorkshopCatalogue
      filters={filters}
      countries={countries}
      cities={cities}
      unknown={unknown}
      rows={page.rows}
      total={page.total}
      pages={page.pages}
      regionLinks={<MappedCountryLinks catalogueId="workshops" />}
    />
  );
}

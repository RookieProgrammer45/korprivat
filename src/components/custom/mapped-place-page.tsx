import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { WorkshopCatalogue } from '@/components/custom/workshop-catalogue';
import { LocaleLink as Link } from '@/components/locale-link';
import { countriesFor, rowsFor } from '@/lib/discovery/mapped-place-index';
import { pageOfWorkshops, workshopCities, workshopsForCity } from '@/lib/discovery/workshops';
import { intlLocale } from '@/lib/intl-locale';
import { absoluteUrl, publicAlternatesFor } from '@/lib/seo/alternates';
import { localePath } from '@/lib/seo/locale-path';
import {
  catalogueById,
  citiesFromRows,
  indexableCities,
  type MappedCatalogueId,
  MIN_INDEXED_PLACES,
  mappedPlacePath,
} from '@/lib/seo/mapped-places';
import { siteName } from '@/lib/site';

async function catalogueTitle(id: MappedCatalogueId): Promise<string> {
  if (id === 'workshops') {
    const t = await getTranslations('workshopPage');
    return t('title');
  }
  const t = await getTranslations('mappedDirectory');
  if (id === 'dealers') return t('titleDealers');
  if (id === 'parts') return t('titleParts');
  if (id === 'tires') return t('titleTires');
  if (id === 'inspection') return t('titleInspection');
  return t('titleSchools');
}

function regionName(locale: string, country: string): string {
  const regions = new Intl.DisplayNames([intlLocale(locale)], { type: 'region' });
  return regions.of(country) ?? country;
}

export async function mappedPlaceMetadata(
  id: MappedCatalogueId,
  country?: string,
  citySlug?: string,
  pageParam?: string,
): Promise<Metadata> {
  const catalogue = catalogueById(id);
  const locale = await getLocale();
  const t = await getTranslations('mappedPlace');
  const name = await catalogueTitle(id);
  if (!country) {
    const title = name;
    const description = t('descriptionHub', { catalogue: name });
    return {
      title,
      description,
      alternates: await publicAlternatesFor(catalogue.path),
      openGraph: {
        type: 'website',
        siteName,
        title: `${title} · ${siteName}`,
        description,
        url: absoluteUrl(localePath(locale, catalogue.path)),
      },
    };
  }
  const code = country.toUpperCase();
  if (!countriesFor(catalogue).includes(code)) {
    return { title: 'Not found', robots: { index: false, follow: false } };
  }
  const rows = rowsFor(catalogue, code);
  const cities = citiesFromRows(rows);
  const countryLabel = regionName(locale, code);
  const page = pageNumber(pageParam);
  if (!citySlug) {
    const title = t('titleCountry', { catalogue: name, country: countryLabel });
    const description = t('descriptionCountry', { country: countryLabel });
    const path = mappedPlacePath(catalogue.path, code);
    return {
      title,
      description,
      alternates: await publicAlternatesFor(path),
      openGraph: {
        type: 'website',
        siteName,
        title: `${title} · ${siteName}`,
        description,
        url: absoluteUrl(localePath(locale, path)),
      },
    };
  }
  const city = cities.find((item) => item.slug === citySlug);
  if (!city) return { title: 'Not found', robots: { index: false, follow: false } };
  const title = t('titleCity', { catalogue: name, city: city.name, country: countryLabel });
  const description = t('descriptionCity', {
    count: city.count,
    city: city.name,
    country: countryLabel,
  });
  const path = mappedPlacePath(catalogue.path, code, city.slug);
  const indexable = city.count >= MIN_INDEXED_PLACES && page === 1;
  return {
    title,
    description,
    alternates: await publicAlternatesFor(path),
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: {
      type: 'website',
      siteName,
      title: `${title} · ${siteName}`,
      description,
      url: absoluteUrl(localePath(locale, path)),
    },
  };
}

export async function MappedCountryLinks({ catalogueId }: { catalogueId: MappedCatalogueId }) {
  const catalogue = catalogueById(catalogueId);
  const locale = await getLocale();
  const t = await getTranslations('mappedPlace');
  const countries = countriesFor(catalogue)
    .map((country) => ({ country, label: regionName(locale, country) }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
  if (countries.length === 0) return null;
  return (
    <nav aria-label={t('countriesHeading')}>
      <ul className="flex min-w-0 flex-wrap gap-2">
        {countries.map((item) => (
          <li key={item.country}>
            <Link
              href={mappedPlacePath(catalogue.path, item.country)}
              className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm text-foreground"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export async function MappedPlaceView({
  catalogueId,
  country,
  citySlug,
  page,
}: {
  catalogueId: MappedCatalogueId;
  country?: string;
  citySlug?: string;
  page?: string;
}) {
  const catalogue = catalogueById(catalogueId);
  const locale = await getLocale();
  const t = await getTranslations('mappedPlace');
  const copy = await getTranslations(
    catalogueId === 'workshops' ? 'workshopPage' : 'mappedDirectory',
  );
  const name = await catalogueTitle(catalogueId);
  if (!country) {
    return (
      <section className="container-page grid min-w-0 gap-6 py-10 lg:py-14">
        <div className="grid max-w-3xl gap-3">
          <h1 className="font-display text-h1 font-normal leading-tight tracking-tight text-foreground">
            {name}
          </h1>
          <p className="text-body text-muted-foreground">
            {t('descriptionHub', { catalogue: name })}
          </p>
        </div>
        <MappedCountryLinks catalogueId={catalogueId} />
      </section>
    );
  }
  const code = country.toUpperCase();
  if (!countriesFor(catalogue).includes(code)) notFound();
  const rows = rowsFor(catalogue, code);
  const cities = citiesFromRows(rows);
  const countryLabel = regionName(locale, code);
  const currentPage = pageNumber(page);
  if (!citySlug) {
    const linked = indexableCities(cities);
    return (
      <section className="container-page grid min-w-0 gap-6 py-10 lg:py-14">
        <div className="grid max-w-3xl gap-3">
          <h1 className="font-display text-h1 font-normal leading-tight tracking-tight text-foreground">
            {t('titleCountry', { catalogue: name, country: countryLabel })}
          </h1>
          <p className="text-body text-muted-foreground">
            {t('descriptionCountry', { country: countryLabel })}
          </p>
          <p className="text-small text-muted-foreground">{copy('sourceNote')}</p>
        </div>
        {linked.length > 0 ? (
          <nav aria-label={t('citiesHeading')}>
            <ul className="flex min-w-0 flex-wrap gap-2">
              {linked.map((city) => (
                <li key={city.slug}>
                  <Link
                    href={mappedPlacePath(catalogue.path, code, city.slug)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm text-foreground"
                  >
                    {city.name}
                    <span className="text-muted-foreground">{city.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <PlaceList
            path={mappedPlacePath(catalogue.path, code)}
            country={code}
            rows={rows}
            city={null}
            page={currentPage}
          />
        )}
      </section>
    );
  }
  const city = cities.find((item) => item.slug === citySlug);
  if (!city) notFound();
  return (
    <section className="container-page grid min-w-0 gap-6 py-10 lg:py-14">
      <div className="grid max-w-3xl gap-3">
        <p className="text-small text-muted-foreground">
          <Link href={mappedPlacePath(catalogue.path, code)} className="underline">
            {countryLabel}
          </Link>
        </p>
        <h1 className="font-display text-h1 font-normal leading-tight tracking-tight text-foreground">
          {t('titleCity', { catalogue: name, city: city.name, country: countryLabel })}
        </h1>
        <p className="text-small text-muted-foreground">{copy('sourceNote')}</p>
      </div>
      <PlaceList
        path={mappedPlacePath(catalogue.path, code, city.slug)}
        country={code}
        rows={workshopsForCity(rows, city.name)}
        city={city.name}
        page={currentPage}
      />
    </section>
  );
}

function PlaceList({
  path,
  country,
  rows,
  city,
  page,
}: {
  path: string;
  country: string;
  rows: ReturnType<typeof rowsFor>;
  city: string | null;
  page: number;
}) {
  const named = rows.filter((row) => row.city.length > 0);
  const matched = city ? rows : named.length > 0 ? named : rows;
  const paged = pageOfWorkshops(matched, page);
  return (
    <WorkshopCatalogue
      path={path}
      listOnly
      pageQueryOnly
      filters={{ country, city: city ?? 'listed', page }}
      countries={[country]}
      cities={workshopCities(rows)}
      unknown={false}
      rows={paged.rows}
      total={paged.total}
      pages={paged.pages}
    />
  );
}

function pageNumber(value: string | undefined): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

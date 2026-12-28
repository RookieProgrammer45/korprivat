import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { BusinessLogo } from '@/components/custom/business-logo';
import { CatalogueGoogleReviews } from '@/components/custom/catalogue-google-reviews';
import { SCHOOL_LISTING_GRID_CLASS } from '@/components/custom/school-listing-grid';
import { LocaleLink as Link } from '@/components/locale-link';
import { publishedLogo } from '@/lib/discovery/business-logos';
import {
  WORKSHOP_CITY_UNKNOWN,
  type Workshop,
  type WorkshopFilters,
  workshopAddress,
} from '@/lib/discovery/workshops';
import { intlLocale } from '@/lib/intl-locale';
import { localePath } from '@/lib/seo/locale-path';

export async function WorkshopCatalogue({
  filters,
  countries,
  cities,
  unknown,
  rows,
  total,
  pages,
  path = '/verkstad',
  embedded = false,
  title,
  preserve,
  regionLinks,
  hideForm = false,
  pageQueryOnly = false,
  listOnly = false,
}: {
  filters: WorkshopFilters;
  countries: readonly string[];
  cities: readonly string[];
  unknown: boolean;
  rows: readonly Workshop[];
  total: number;
  pages: number;
  path?: string;
  embedded?: boolean;
  title?: string;
  preserve?: Record<string, string | undefined>;
  regionLinks?: ReactNode;
  hideForm?: boolean;
  pageQueryOnly?: boolean;
  listOnly?: boolean;
}) {
  const t = await getTranslations(embedded ? 'mappedDirectory' : 'workshopPage');
  const locale = await getLocale();
  const regions = new Intl.DisplayNames([intlLocale(locale)], { type: 'region' });
  const chosen = filters.city !== null;
  const page = Math.min(filters.page, pages);
  const countryKey = embedded ? 'mapCountry' : 'country';
  const cityKey = embedded ? 'mapCity' : 'city';
  const pageKey = embedded ? 'mapPage' : 'page';

  function hrefFor(next: { country?: string | null; city?: string | null; page?: number }): string {
    const search = new URLSearchParams();
    if (pageQueryOnly) {
      const pageNumber = next.page ?? 1;
      if (pageNumber > 1) search.set(pageKey, String(pageNumber));
      const query = search.toString();
      return localePath(locale, query ? `${path}?${query}` : path);
    }
    if (preserve) {
      for (const [key, value] of Object.entries(preserve)) {
        if (value && key !== countryKey && key !== cityKey && key !== pageKey)
          search.set(key, value);
      }
    }
    const country = next.country === undefined ? filters.country : next.country;
    if (country) search.set(countryKey, country);
    const city = next.city === undefined ? filters.city : next.city;
    if (city) search.set(cityKey, city);
    const pageNumber = next.page ?? 1;
    if (pageNumber > 1) search.set(pageKey, String(pageNumber));
    const query = search.toString();
    return localePath(locale, query ? `${path}?${query}` : path);
  }

  const Heading = embedded ? 'h2' : 'h1';
  const results =
    total === 0 ? (
      <p className="text-small text-muted-foreground">{t('empty')}</p>
    ) : (
      <div className="grid min-w-0 gap-4">
        <p className="text-small text-muted-foreground">{t('count', { count: total })}</p>
        <ul className={SCHOOL_LISTING_GRID_CLASS}>
          {rows.map((row) => (
            <li key={row.id} className="h-full min-w-0">
              <WorkshopCard row={row} />
            </li>
          ))}
        </ul>
        {pages > 1 ? (
          <nav
            className="flex min-w-0 flex-wrap items-center gap-2"
            aria-label={t('pageLabel', { page })}
          >
            {page > 1 ? (
              <Link
                href={hrefFor({ page: page - 1 })}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm text-foreground"
              >
                {t('previous')}
              </Link>
            ) : null}
            <p className="text-small text-muted-foreground">{t('pageLabel', { page })}</p>
            {page < pages ? (
              <Link
                href={hrefFor({ page: page + 1 })}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm text-foreground"
              >
                {t('next')}
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    );
  if (listOnly) return results;
  return (
    <section className="border-t border-border" data-workshop-catalogue={embedded ? 'mapped' : ''}>
      <div
        className={
          embedded
            ? 'grid min-w-0 gap-6 py-10 lg:py-14'
            : 'container-page grid min-w-0 gap-6 py-10 lg:py-14'
        }
      >
        <div className="grid min-w-0 max-w-3xl gap-3">
          <Heading
            className={
              embedded
                ? 'font-display text-h2 font-normal leading-tight tracking-tight text-foreground'
                : 'font-display text-h1 font-normal leading-tight tracking-tight text-foreground'
            }
          >
            {title ?? t('title')}
          </Heading>
          <p className="text-body text-muted-foreground">{t('lead')}</p>
          <p className="text-small text-muted-foreground">{t('sourceNote')}</p>
        </div>
        {hideForm ? null : (
          <form
            action={localePath(locale, path)}
            className="grid min-w-0 gap-3 rounded-[1.25rem] border border-border bg-card p-4 sm:grid-cols-[minmax(12rem,16rem)_minmax(12rem,20rem)_auto] sm:items-end"
          >
            {preserve
              ? Object.entries(preserve).map(([key, value]) =>
                  value && key !== countryKey && key !== cityKey && key !== pageKey ? (
                    <input key={key} type="hidden" name={key} value={value} />
                  ) : null,
                )
              : null}
            <label className="grid min-w-0 gap-2 text-small text-muted-foreground">
              {t('countryLabel')}
              <select
                name={countryKey}
                defaultValue={filters.country ?? ''}
                className="min-h-11 rounded-full border border-border bg-card px-4 text-sm text-foreground"
              >
                {embedded || regionLinks ? <option value="">{t('countryAll')}</option> : null}
                {countries.map((country) => (
                  <option key={country} value={country}>
                    {regions.of(country) ?? country}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid min-w-0 gap-2 text-small text-muted-foreground">
              {t('cityLabel')}
              <select
                name={cityKey}
                defaultValue={filters.city ?? ''}
                className="min-h-11 rounded-full border border-border bg-card px-4 text-sm text-foreground"
              >
                <option value="">{t('cityAll')}</option>
                {unknown ? <option value={WORKSHOP_CITY_UNKNOWN}>{t('cityUnknown')}</option> : null}
                {filters.city &&
                filters.city !== WORKSHOP_CITY_UNKNOWN &&
                !cities.some((city) => city === filters.city) ? (
                  <option value={filters.city}>{filters.city}</option>
                ) : null}
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-foreground bg-foreground px-4 text-sm text-background"
            >
              {t('filter')}
            </button>
          </form>
        )}
        {!filters.country && regionLinks ? (
          regionLinks
        ) : embedded && !filters.country ? (
          <p className="text-small text-muted-foreground">{t('chooseCountry')}</p>
        ) : !chosen ? (
          <p className="text-small text-muted-foreground">{t('chooseCity')}</p>
        ) : (
          results
        )}
      </div>
    </section>
  );
}

function WorkshopCard({ row }: { row: Workshop }) {
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:rounded-[1.25rem] dark:bg-card">
      <a
        href={row.website || row.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="flex min-w-0 flex-1 flex-col outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <WorkshopBody row={row} />
      </a>
      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        <CatalogueGoogleReviews objectId={row.id} country={row.country} />
      </div>
    </article>
  );
}

async function WorkshopBody({ row }: { row: Workshop }) {
  const t = await getTranslations('workshopPage');
  const address = row.street || row.postcode ? workshopAddress(row) : '';
  return (
    <>
      <span className="dlu-school-photo dlu-school-photo--compact">
        <BusinessLogo
          src={publishedLogo(row.id)}
          fallback={row.name.slice(0, 1)}
          className="h-full w-full"
        />
      </span>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-2.5 sm:p-4">
        <div className="min-w-0">
          <p className="truncate text-[11px] leading-snug text-muted-foreground sm:text-small">
            {row.city || t('cityUnknown')}
          </p>
          <h3 className="line-clamp-2 break-words font-display text-sm font-normal leading-snug tracking-tight text-foreground sm:text-h4 sm:leading-normal">
            {row.name}
          </h3>
        </div>
        <p className="text-small text-foreground">{address || t('addressMissing')}</p>
      </div>
    </>
  );
}

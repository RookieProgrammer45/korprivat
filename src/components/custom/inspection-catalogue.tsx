import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { BusinessLogo } from '@/components/custom/business-logo';
import { CatalogueGoogleReviews } from '@/components/custom/catalogue-google-reviews';
import { CatalogueOutboundLink } from '@/components/custom/catalogue-outbound-link';
import { SCHOOL_LISTING_GRID_CLASS } from '@/components/custom/school-listing-grid';
import { LocaleLink as Link } from '@/components/locale-link';
import { publishedLogo } from '@/lib/discovery/business-logos';
import {
  groupInspectionsByCurrency,
  type InspectionFilters,
  type InspectionKind,
  type InspectionVehicle,
  type PublishedInspection,
} from '@/lib/discovery/inspections';
import { intlLocale } from '@/lib/intl-locale';
import { inspectionSearchPath } from '@/lib/seo/inspection-search-path';

const VEHICLES: InspectionVehicle[] = ['car', 'motorcycle', 'heavy', 'van'];
const INSPECTIONS: InspectionKind[] = ['periodic', 'retest', 'periodicEmissions'];

const COUNTRY_ORDER = ['SE', 'NO', 'DK', 'DE', 'ES', 'GB'];

export async function InspectionCatalogue({
  filters,
  rows,
  countries,
}: {
  filters: InspectionFilters;
  rows: PublishedInspection[];
  countries: string[];
}) {
  const t = await getTranslations('inspectionPage');
  const locale = await getLocale();
  const groups = groupInspectionsByCurrency(rows);
  const countryRank = (code: string) => {
    const index = COUNTRY_ORDER.indexOf(code);
    return index === -1 ? COUNTRY_ORDER.length : index;
  };
  const orderedCountries = [...countries].sort((a, b) => countryRank(a) - countryRank(b));

  const hrefFor = (next: Partial<InspectionFilters> & { country?: string | null }) =>
    inspectionSearchPath({
      country: next.country === undefined ? filters.country : next.country,
      vehicle: next.vehicle ?? filters.vehicle,
      inspection: next.inspection ?? filters.inspection,
    });

  return (
    <section className="border-t border-border" data-inspection-catalogue="">
      <div className="container-page grid min-w-0 gap-6 py-10 lg:py-14">
        <div className="grid min-w-0 max-w-3xl gap-3">
          <h1 className="font-display text-h1 font-normal leading-tight tracking-tight text-foreground">
            {t('title')}
          </h1>
          <p className="text-body text-muted-foreground">{t('lead')}</p>
        </div>

        <div className="grid min-w-0 gap-4">
          <FilterRow label={t('countryLabel')}>
            <FilterLink href={hrefFor({ country: null })} current={filters.country === null}>
              {t('countryAll')}
            </FilterLink>
            {orderedCountries.map((country) => (
              <FilterLink
                key={country}
                href={hrefFor({ country })}
                current={filters.country === country}
              >
                {t(`countries.${country}`)}
              </FilterLink>
            ))}
          </FilterRow>
          <FilterRow label={t('vehicleLabel')}>
            {VEHICLES.map((vehicle) => (
              <FilterLink
                key={vehicle}
                href={hrefFor({ vehicle })}
                current={filters.vehicle === vehicle}
              >
                {t(`vehicles.${vehicle}`)}
              </FilterLink>
            ))}
          </FilterRow>
          <FilterRow label={t('inspectionLabel')}>
            {INSPECTIONS.map((inspection) => (
              <FilterLink
                key={inspection}
                href={hrefFor({ inspection })}
                current={filters.inspection === inspection}
              >
                {t(`inspections.${inspection}`)}
              </FilterLink>
            ))}
          </FilterRow>
        </div>

        {rows.length === 0 ? (
          <p className="text-small text-muted-foreground">{t('empty')}</p>
        ) : (
          groups.map((group) => (
            <div key={group.currency} className="grid min-w-0 gap-4">
              {groups.length > 1 ? (
                <h2 className="font-display text-h3 font-normal tracking-tight text-foreground">
                  {t('currencyGroup', { currency: group.currency })}
                </h2>
              ) : null}
              <ul className={SCHOOL_LISTING_GRID_CLASS}>
                {group.rows.map((row) => (
                  <li key={row.id} className="h-full min-w-0">
                    <InspectionCard row={row} locale={locale} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-2">
      <p className="text-small text-muted-foreground">{label}</p>
      <div className="flex min-w-0 flex-wrap gap-2">{children}</div>
    </div>
  );
}

function FilterLink({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={current ? 'true' : undefined}
      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${
        current
          ? 'border-foreground bg-foreground text-background'
          : 'border-border bg-card text-foreground'
      }`}
    >
      {children}
    </Link>
  );
}

async function InspectionCard({ row, locale }: { row: PublishedInspection; locale: string }) {
  const t = await getTranslations('inspectionPage');
  const price = `${new Intl.NumberFormat(intlLocale(locale), {
    minimumFractionDigits: Number.isInteger(row.amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(row.amount)} ${row.currency}`;
  const place = row.place || t(`countries.${row.country}`);

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:rounded-[1.25rem] dark:bg-card">
      <CatalogueOutboundLink
        catalogue="inspection"
        itemId={row.id}
        href={row.sourceUrl}
        className="flex min-w-0 flex-1 flex-col outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <span className="dlu-school-photo dlu-school-photo--compact">
          <BusinessLogo
            src={publishedLogo(row.id)}
            fallback={row.provider.slice(0, 1)}
            className="h-full w-full"
          />
        </span>
        <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-2.5 sm:p-4">
          <div className="min-w-0">
            <p className="truncate text-[11px] leading-snug text-muted-foreground sm:text-small">
              {place}
            </p>
            <h3 className="line-clamp-2 break-words font-display text-sm font-normal leading-snug tracking-tight text-foreground sm:text-h4 sm:leading-normal">
              {row.provider}
            </h3>
          </div>
          {row.priceKind === 'from' ? (
            <p className="text-small text-muted-foreground">{t('priceFrom')}</p>
          ) : null}
          {row.priceKind === 'maximum' ? (
            <p className="text-small text-foreground">{t('priceMaximum')}</p>
          ) : null}
          <p className="dlu-school-price break-words">{price}</p>
          <div className="mt-auto flex flex-col gap-2">
            <span className="dlu-chip max-w-full truncate">
              {t(`inspections.${row.inspection}`)}
            </span>
            {row.notes.length > 0 ? (
              <p className="line-clamp-3 text-[11px] leading-snug text-muted-foreground sm:text-small">
                {row.notes.map((note) => t(`notes.${note}`)).join(' ')}
              </p>
            ) : null}
            <p className="text-[11px] text-muted-foreground sm:text-small">{t('source')}</p>
          </div>
        </div>
      </CatalogueOutboundLink>
      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        <CatalogueGoogleReviews objectId={row.id} country={row.country} />
      </div>
    </article>
  );
}

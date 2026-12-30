// Programmatic SEO routes merged into /sitemap.xml. Prefer the Nordic
// locations registry over one-off city files — add a row in nordic-locations.ts.
import type { MetadataRoute } from 'next';
import { leaseCountries, publishedLeases } from '@/lib/discovery/leasing';
import { catalogueWebsiteDown, listCatalogueSchools } from '@/lib/discovery/nordic-catalogue';
import { parkingCities, parkingCountries } from '@/lib/discovery/parking';
import { publishedLessonCountForCities } from '@/lib/discovery/published-prices';
import { publishedTaxiTraining, taxiCountries } from '@/lib/discovery/taxi-training';
import { indexableLocationPaths } from '@/lib/seo/catalogue-locations';
import { isLessonComparisonEligible, lessonComparisonPath } from '@/lib/seo/lesson-comparison-path';
import { placeSlug } from '@/lib/seo/mapped-places';
import { NORDIC_LOCATIONS } from '@/lib/seo/nordic-locations';
import { listIndexableInstructors } from '@/lib/seo/public-instructor';
import { schoolPath } from '@/lib/seo/school-slugs';
import { listPublicListings } from '@/lib/vehicle-sales/listings';

/** App-absolute `path` (e.g. /items/aatrox) + optional Next sitemap fields. */
export type SeoRoute = { path: string } & Omit<MetadataRoute.Sitemap[number], 'url'>;

const EDITORIAL: SeoRoute[] = [
  { path: '/salj-bil', priority: 0.7, changeFrequency: 'weekly', lastModified: '2026-11-28' },
  { path: '/bilar-till-salu', priority: 0.7, changeFrequency: 'daily', lastModified: '2026-11-28' },
  {
    path: '/blog/jobba-med-bil',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-11-28',
  },
  {
    path: '/blog/jamfor-bilpriser',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-11-27',
  },
  {
    path: '/blog/vad-kostar-besiktning',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-11-27',
  },
  {
    path: '/blog/jamfor-parkeringspris',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-11-27',
  },
  {
    path: '/blog/korkort-b-norrkoping',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-12-30',
  },
  {
    path: '/blog/korkort-b-linkoping',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-12-28',
  },
  {
    path: '/blog/korkort-b-vasteras',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-12-23',
  },
  {
    path: '/blog/korkort-b-uppsala',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-12-21',
  },
  {
    path: '/blog/korkort-b-stockholm',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-12-02',
  },
  {
    path: '/blog/korkort-b-lund',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-11-30',
  },
  { path: '/southern-sweden', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/western-northern-sweden', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/handledare', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/pricing', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/bilhandlare', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/reservdelar', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/besiktning', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/dack', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/verkstad', priority: 0.8, changeFrequency: 'weekly', lastModified: '2026-11-28' },
  { path: '/taxiutbildning', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/privatleasing', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/parkering', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/for-skolor', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/for-instructors', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/om-oss', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/blog', priority: 0.6, changeFrequency: 'weekly' },
  {
    path: '/blog/korkort-b-steg-for-steg',
    priority: 0.75,
    changeFrequency: 'monthly',
    lastModified: '2026-10-26',
  },
  {
    path: '/blog/swedish-drivers-license-expat-stockholm',
    priority: 0.7,
    changeFrequency: 'monthly',
  },
  {
    path: '/blog/handledare-ovningskorning-sverige',
    priority: 0.75,
    changeFrequency: 'monthly',
  },
  {
    path: '/blog/kostnad-korkort-sverige',
    priority: 0.75,
    changeFrequency: 'monthly',
  },
  {
    path: '/blog/trafikskola-eller-handledare',
    priority: 0.75,
    changeFrequency: 'monthly',
  },
];

/** One sitemap file holds at most 50,000 URLs; the catalogue routes share it. */
const MAX_SITEMAP_SCHOOLS = 20_000;

function filterCitiesFor(location: (typeof NORDIC_LOCATIONS)[number]): string[] {
  if (typeof location.filterCity === 'string') return [location.filterCity];
  if (location.filterCity) return [...location.filterCity];
  return [location.name];
}

export async function seoRoutes(): Promise<SeoRoute[]> {
  const locationRoutes: SeoRoute[] = indexableLocationPaths().map((path) => ({
    path,
    priority: path === '/locations' ? 0.85 : path.split('/').length <= 3 ? 0.8 : 0.7,
    changeFrequency: 'weekly' as const,
  }));

  // PriceRunner pages: only cities with enough ordinary website lesson prices.
  const lessonComparisonRoutes: SeoRoute[] = NORDIC_LOCATIONS.filter((location) => {
    if (location.country !== 'se' || location.kind !== 'city' || !location.marketplaceLive) {
      return false;
    }
    return isLessonComparisonEligible(publishedLessonCountForCities(filterCitiesFor(location)));
  }).map((location) => ({
    path: lessonComparisonPath(location),
    priority: 0.85,
    changeFrequency: 'weekly' as const,
  }));

  const catalogueRoutes: SeoRoute[] = listCatalogueSchools()
    .filter((school) => !catalogueWebsiteDown(school.id))
    .map((school) => ({
      path: schoolPath(school),
      priority: 0.65,
      changeFrequency: 'weekly' as const,
    }));

  let instructorRoutes: SeoRoute[] = [];
  try {
    const rows = await listIndexableInstructors(MAX_SITEMAP_SCHOOLS);
    instructorRoutes = rows.map((row) => ({
      path: schoolPath(row),
      priority: 0.65,
      changeFrequency: 'weekly' as const,
    }));
  } catch {
    instructorRoutes = [];
  }

  let carRoutes: SeoRoute[] = [];
  try {
    const cars = await listPublicListings();
    carRoutes = cars.map((car) => ({
      path: `/bilar-till-salu/${car.id}`,
      priority: 0.55,
      changeFrequency: 'weekly' as const,
    }));
  } catch {
    carRoutes = [];
  }

  return [
    ...EDITORIAL,
    ...locationRoutes,
    ...lessonComparisonRoutes,
    ...catalogueRoutes,
    ...instructorRoutes,
    ...carRoutes,
    ...publishedCatalogueRoutes(),
  ];
}

/** Country and place pages for the priced catalogues. */
export function publishedCatalogueRoutes(): SeoRoute[] {
  const paths = new Set<string>();
  const add = (path: string) => {
    if (path.split('/').pop()) paths.add(path);
  };
  for (const country of parkingCountries()) {
    const code = country.toLowerCase();
    add(`/parkering/${code}`);
    for (const city of parkingCities(country)) add(`/parkering/${code}/${city}`);
  }
  for (const country of leaseCountries()) {
    const code = country.toLowerCase();
    add(`/privatleasing/${code}`);
    for (const row of publishedLeases()) {
      if (row.country !== country) continue;
      const slug = placeSlug(row.place);
      if (slug) add(`/privatleasing/${code}/${slug}`);
    }
  }
  for (const country of taxiCountries()) {
    const code = country.toLowerCase();
    add(`/taxiutbildning/${code}`);
    for (const row of publishedTaxiTraining()) {
      if (row.country !== country) continue;
      const slug = placeSlug(row.place);
      if (slug) add(`/taxiutbildning/${code}/${slug}`);
    }
  }
  return [...paths].sort().map((path) => ({
    path,
    priority: path.split('/').length > 3 ? 0.7 : 0.8,
    changeFrequency: 'weekly' as const,
  }));
}

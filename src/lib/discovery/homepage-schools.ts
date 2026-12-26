// Homepage school grid: same public card shape as the directory, ranked for the
// visitor's catalogue country (Vercel geo headers) up to HOMEPAGE_SCHOOL_PREVIEW_LIMIT.
import 'server-only';
import type { Prisma } from '@prisma/client';
import { buildVerifiedProviderActivationWhere } from '@/lib/business/provider-activation';
import { hasCanonicalCategory } from '@/lib/business/public-instructor';
import { HOMEPAGE_SCHOOL_PREVIEW_LIMIT } from '@/lib/catalog-preview';
import { type InstructorFilteredItem, LISTING_CONTACT_SELECT } from '@/lib/contracts/instructors';
import { prisma } from '@/lib/db';
import { assemblePublicDirectoryItems } from '@/lib/discovery/public-listing';
import { compareByPublishedLessonPrice } from '@/lib/discovery/published-lesson-order';
import {
  heavyListingWhere,
  lightCatalogueWhere,
  motorcycleListingWhere,
  publishesMotorcycle,
} from '@/lib/discovery/published-prices';
import {
  homepageSchoolRegionScore,
  type VisitorCatalogueRegion,
} from '@/lib/discovery/visitor-catalogue-region';
import { heroCategoryMatches, parseHeroSearchCategory } from '@/lib/seo/school-search-path';

/** Schools the public directory can show, for the hero panel count. */
export async function countPublicSchools(): Promise<number> {
  return prisma.instructor.count({ where: await buildVerifiedProviderActivationWhere() });
}

/** Schools that publish truck, bus or YKB training. */
export async function countHeavySchools(): Promise<number> {
  return prisma.instructor.count({
    where: { AND: [await buildVerifiedProviderActivationWhere(), heavyListingWhere('all')] },
  });
}

/** Scan enough rows to fill 20 after country/region ranking. */
const WINDOW = 800;

export async function listHomepageSchools(
  limit = HOMEPAGE_SCHOOL_PREVIEW_LIMIT,
  region: VisitorCatalogueRegion = { countryCode: 'se', regionSlug: null },
  category?: string | null,
): Promise<InstructorFilteredItem[]> {
  const licence = parseHeroSearchCategory(category);
  const where: Prisma.InstructorWhereInput[] = [
    await buildVerifiedProviderActivationWhere(),
    lightCatalogueWhere(),
  ];
  if (licence === 'A') where.push({ OR: [{ categories: { has: 'A' } }, motorcycleListingWhere()] });
  else if (licence && licence !== 'B') where.push({ categories: { has: licence } });

  const raw = await prisma.instructor.findMany({
    where: { AND: where },
    select: LISTING_CONTACT_SELECT,
    orderBy: [{ city: 'asc' }, { name: 'asc' }],
    take: WINDOW,
  });

  const rows = raw
    .filter((row) => hasCanonicalCategory(row))
    .filter((row) =>
      heroCategoryMatches(
        publishesMotorcycle(row.id) ? [...row.categories, 'A'] : row.categories,
        category,
      ),
    )
    .map((row) => ({ row, score: homepageSchoolRegionScore(row.id, region) }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (
        a.row.city.localeCompare(b.row.city, 'sv') || a.row.name.localeCompare(b.row.name, 'sv')
      );
    })
    .slice(0, Math.max(limit * 3, limit))
    .map((entry) => entry.row);

  const items = await assemblePublicDirectoryItems(rows, { includeReviewBodies: false });
  // Within the geo window, PriceRunner order: cheapest published website lesson first.
  return [...items].sort(compareByPublishedLessonPrice).slice(0, limit);
}

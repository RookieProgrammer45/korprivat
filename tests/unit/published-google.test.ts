import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({ prisma: {} }));

import { toPublicInstructor } from '@/lib/business/public-instructor';
import { asPublishedGooglePlace, publishedGooglePlace } from '@/lib/discovery/published-google';

const RINGENS_LISTING = '9c9834f3-6961-421f-9068-646173837471';
const ISAKS_SCHOOL = 'isaks-trafikskola-ab';

function publicRow(
  id: string,
  google: { rating: number | null; count: number | null; mapsUri: string | null },
) {
  return toPublicInstructor(
    {
      id,
      userId: null,
      name: 'City Trafikskola',
      city: 'Stockholm',
      serviceArea: null,
      categories: ['B'],
      hourlyRateSek: 0,
      bio: '',
      photoUrl: '',
      englishSpeaking: false,
      cancellationPolicyTier: null,
      bookingMode: null,
      providerRole: 'SCHOOL',
      googleRating: google.rating,
      googleReviewCount: google.count,
      googleMapsUri: google.mapsUri,
    },
    { verificationStatus: 'unverified', reviewSummary: { count: 0, averageRating: null } },
    null,
  );
}

describe('publishedGooglePlace', () => {
  it('does not statically import the world overlay file', () => {
    const source = readFileSync('src/lib/discovery/published-google.ts', 'utf8');
    expect(source).not.toMatch(/published-places\.json/);
  });

  it('returns the Google Maps rating for Ringens Bilskola', () => {
    const place = publishedGooglePlace(RINGENS_LISTING);
    expect(place).not.toBeNull();
    expect(place?.rating).toBeGreaterThanOrEqual(1);
    expect(place?.rating).toBeLessThanOrEqual(5);
    expect(place?.reviewCount).toBeGreaterThan(0);
    expect(place?.mapsUri).toMatch(/^https:\/\/www\.google\.com\/maps\//);
  });

  it('returns null when no Maps listing is stored', () => {
    expect(publishedGooglePlace('missing-listing-id')).toBeNull();
    expect(publishedGooglePlace('')).toBeNull();
    expect(publishedGooglePlace(null)).toBeNull();
  });

  it('returns a Google Maps rating for Swedish catalogue objects', () => {
    const workshop = publishedGooglePlace('node/2995699851', 'SE');
    const dealer = publishedGooglePlace('se-borjessonslastbilar-se');
    const tires = publishedGooglePlace('se-brandt-car-change');
    const taxi = publishedGooglePlace('se-kompassen-course');
    const parking = publishedGooglePlace('se-goteborg-focus');
    for (const place of [workshop, dealer, tires, taxi, parking]) {
      expect(place).not.toBeNull();
      expect(place?.rating).toBeGreaterThanOrEqual(1);
      expect(place?.rating).toBeLessThanOrEqual(5);
      expect(place?.reviewCount).toBeGreaterThan(0);
      expect(place?.mapsUri).toMatch(/^https:\/\/www\.google\.com\/maps\//);
    }
  });

  it('returns a Google Maps rating for catalogue objects outside Sweden', () => {
    const norwayDealer = publishedGooglePlace('no-altamotorsenter-no');
    const denmarkDealer = publishedGooglePlace('dk-am-dk-greve');
    const finlandWorkshop = publishedGooglePlace('node/12635902488', 'FI');
    const norwayWorkshop = publishedGooglePlace('node/3640858374', 'NO');
    for (const place of [norwayDealer, denmarkDealer, finlandWorkshop, norwayWorkshop]) {
      expect(place).not.toBeNull();
      expect(place?.rating).toBeGreaterThanOrEqual(1);
      expect(place?.rating).toBeLessThanOrEqual(5);
      expect(place?.reviewCount).toBeGreaterThan(0);
      expect(place?.mapsUri).toMatch(/^https:\/\/www\.google\.com\/maps\//);
    }
  });
});

describe('asPublishedGooglePlace', () => {
  const mapsUri = 'https://www.google.com/maps/search/?api=1&query=Test&query_place_id=ChIJTest';

  it('keeps quoted Google reviews from the snapshot', () => {
    const place = asPublishedGooglePlace({
      placeId: 'ChIJTest',
      name: 'Test Verkstad',
      rating: 4.6,
      reviewCount: 12,
      mapsUri,
      website: null,
      syncedAt: '2026-12-27',
      reviews: [
        {
          id: 'r1',
          authorName: 'Anna',
          rating: 5,
          comment: 'Snabb service',
          relativeTime: '2 månader sedan',
        },
      ],
    });
    expect(place?.reviews).toEqual([
      {
        id: 'r1',
        authorName: 'Anna',
        rating: 5,
        comment: 'Snabb service',
        relativeTime: '2 månader sedan',
      },
    ]);
  });

  it('drops review quotes that are missing a comment or a 1–5 rating', () => {
    const place = asPublishedGooglePlace({
      placeId: 'ChIJTest',
      name: 'Test Verkstad',
      rating: 4.6,
      reviewCount: 12,
      mapsUri,
      website: null,
      syncedAt: '2026-12-27',
      reviews: [
        { id: 'empty', authorName: 'A', rating: 5, comment: '  ', relativeTime: null },
        { id: 'bad', authorName: 'B', rating: 9, comment: 'Bra', relativeTime: null },
      ],
    });
    expect(place?.reviews).toEqual([]);
  });
});

describe('toPublicInstructor Google overlay', () => {
  it('fills rating, count and Maps link from the snapshot when the listing row has none', () => {
    const row = publicRow(RINGENS_LISTING, { rating: null, count: null, mapsUri: null });
    expect(row.googleRating).toBeGreaterThan(0);
    expect(row.googleReviewCount).toBeGreaterThan(0);
    expect(row.googleMapsUri).toMatch(/^https:\/\/www\.google\.com\/maps\//);
  });

  it('keeps the listing row rating when one is already stored', () => {
    const row = publicRow(RINGENS_LISTING, {
      rating: 4.1,
      count: 3,
      mapsUri: 'https://maps.google.com/?cid=1',
    });
    expect(row.googleRating).toBe(4.1);
    expect(row.googleReviewCount).toBe(3);
    expect(row.googleMapsUri).toBe('https://maps.google.com/?cid=1');
  });

  it('fills review quotes from the Maps snapshot when the listing has none stored', () => {
    const overlay = publishedGooglePlace(RINGENS_LISTING);
    const row = toPublicInstructor(
      {
        id: RINGENS_LISTING,
        userId: null,
        name: 'Ringens Bilskola',
        city: 'Stockholm',
        serviceArea: null,
        categories: ['B'],
        hourlyRateSek: 0,
        bio: '',
        photoUrl: '',
        englishSpeaking: false,
        cancellationPolicyTier: null,
        bookingMode: null,
        providerRole: 'SCHOOL',
        googleRating: null,
        googleReviewCount: null,
        googleMapsUri: null,
      },
      {
        verificationStatus: 'unverified',
        reviewSummary: { count: 0, averageRating: null },
        googleReviews: [],
      },
      null,
    );
    expect(row.googleReviews).toEqual(overlay?.reviews ?? []);
  });
});

describe('Google-found school mark', () => {
  it('stores a real logo for Isaks Trafikskola after the Google website lookup', async () => {
    const { publishedLogo } = await import('@/lib/discovery/business-logos');
    expect(publishedLogo(ISAKS_SCHOOL)).toMatch(/^https:\/\//);
  });
});

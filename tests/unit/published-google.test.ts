import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({ prisma: {} }));

import { toPublicInstructor } from '@/lib/business/public-instructor';
import { publishedGooglePlace } from '@/lib/discovery/published-google';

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
});

describe('Google-found school mark', () => {
  it('stores a real logo for Isaks Trafikskola after the Google website lookup', async () => {
    const { publishedLogo } = await import('@/lib/discovery/business-logos');
    expect(publishedLogo(ISAKS_SCHOOL)).toMatch(/^https:\/\//);
  });
});

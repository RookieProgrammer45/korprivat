import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({ prisma: {} }));

import { toPublicInstructor } from '@/lib/business/public-instructor';
import { motorcycleListingWhere, publishesMotorcycle } from '@/lib/discovery/published-prices';
import { motorcycleFromPages } from '../../scripts/school-prices/motorcycle';

const page = (text: string, url = 'https://skola.se/') => motorcycleFromPages([{ url, text }]);

function publicCategories(id: string) {
  return toPublicInstructor(
    {
      id,
      userId: null,
      name: 'Skola',
      city: 'Kalmar',
      serviceArea: null,
      categories: ['B'],
      hourlyRateSek: 0,
      bio: '',
      photoUrl: '',
      englishSpeaking: false,
      cancellationPolicyTier: null,
      bookingMode: null,
      providerRole: 'SCHOOL',
    },
    { verificationStatus: 'verified', reviewSummary: { count: 0, averageRating: null } },
    null,
  ).categories;
}

describe('motorcycle training on a school website', () => {
  it('records the sentence and page that state the training', () => {
    expect(page('Hem\nKörlektion MC 80 min')).toEqual({
      evidence: 'Körlektion MC 80 min',
      sourceUrl: 'https://skola.se/',
    });
    expect(page('Vi erbjuder körkortsutbildning för bil, MC och släp.')).not.toBeNull();
  });

  it('ignores risk courses, theory, other businesses, and a bare mention', () => {
    expect(page('Riskutbildning MC')).toBeNull();
    expect(page('Teorikurs bil/MC 1 500 kr')).toBeNull();
    expect(page('Körlektion MC 80 min', 'https://skola.se/risk2-mc/')).toBeNull();
    expect(page('Vi erbjuder smarta tjänster för mc-handlare.')).toBeNull();
    expect(page('Vi har tyvärr inte MC-utbildning.')).toBeNull();
    expect(page('MC')).toBeNull();
  });

  it('shows and filters category A only for schools with that evidence', () => {
    const [id] = motorcycleListingWhere().id.in;
    expect(id && publishesMotorcycle(id)).toBe(true);
    expect(publicCategories(id as string)).toEqual(['A', 'B']);
    expect(publicCategories('no-evidence')).toEqual(['B']);
  });
});

import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { publishedLogo } from '@/lib/discovery/business-logos';

describe('publishedLogo', () => {
  it('returns the stored mark for a school-prices id', () => {
    expect(publishedLogo('ringensbilskola-se')).toMatch(/^https:\/\//);
  });

  it('returns the same mark for the live listing id of that school', () => {
    const schoolMark = publishedLogo('ringensbilskola-se');
    expect(schoolMark).toMatch(/^https:\/\//);
    expect(publishedLogo('9c9834f3-6961-421f-9068-646173837471')).toBe(schoolMark);
  });

  it('returns the Allians mark for the Kungsholmen listing', () => {
    expect(publishedLogo('f2c62f4d-4fef-4746-bfb0-5b4c8e6cab99')).toMatch(
      /^https:\/\/www\.allianstrafikskola\.se\//,
    );
  });

  it('returns the Trafiko mark for the live Trafiko listing', () => {
    const schoolMark = publishedLogo('trafiko-se');
    expect(schoolMark).toMatch(/^https:\/\//);
    expect(publishedLogo('b1a91214-6189-4ba1-9991-5a34639c12f4')).toBe(schoolMark);
  });

  it('returns null when no mark is stored', () => {
    expect(publishedLogo('missing-school-id')).toBeNull();
    expect(publishedLogo('')).toBeNull();
    expect(publishedLogo(null)).toBeNull();
  });
});

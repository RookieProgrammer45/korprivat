import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPublicSchoolsForLocation } = vi.hoisted(() => ({
  mockPublicSchoolsForLocation: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/discovery/public-listing', () => ({
  publicSchoolsForLocation: mockPublicSchoolsForLocation,
}));

import { stockholmListedSchoolCount } from '@/lib/contact/stockholm-listed-count';

describe('stockholmListedSchoolCount', () => {
  beforeEach(() => {
    mockPublicSchoolsForLocation.mockReset();
  });

  it('counts the schools listed on the Stockholm catalogue page', async () => {
    mockPublicSchoolsForLocation.mockResolvedValueOnce([
      { id: 'school_a' },
      { id: 'school_b' },
      { id: 'school_c' },
    ]);

    await expect(stockholmListedSchoolCount()).resolves.toBe(3);
    expect(mockPublicSchoolsForLocation).toHaveBeenCalledWith(
      expect.objectContaining({ country: 'se', slug: 'stockholm', kind: 'city' }),
    );
  });
});

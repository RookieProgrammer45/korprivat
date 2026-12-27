import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockInstructorFindFirst,
  mockInstructorFindUnique,
  mockInstructorFindMany,
  mockInstructorDeleteMany,
  mockLicenseFindUnique,
  mockBookingCount,
  mockReviewCount,
  mockGoogleReviewDeleteMany,
  mockSlotDeleteMany,
} = vi.hoisted(() => ({
  mockInstructorFindFirst: vi.fn(),
  mockInstructorFindUnique: vi.fn(),
  mockInstructorFindMany: vi.fn(),
  mockInstructorDeleteMany: vi.fn(),
  mockLicenseFindUnique: vi.fn(),
  mockBookingCount: vi.fn(),
  mockReviewCount: vi.fn(),
  mockGoogleReviewDeleteMany: vi.fn(),
  mockSlotDeleteMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    instructor: {
      findMany: mockInstructorFindMany,
      findFirst: mockInstructorFindFirst,
      findUnique: mockInstructorFindUnique,
      deleteMany: mockInstructorDeleteMany,
    },
    instructorLicense: {
      findMany: async () => [],
      findUnique: mockLicenseFindUnique,
    },
    booking: { count: mockBookingCount },
    review: { count: mockReviewCount },
    googleReview: { deleteMany: mockGoogleReviewDeleteMany },
    availabilitySlot: { deleteMany: mockSlotDeleteMany },
  },
}));

import { isDemoInstructorId } from '@/lib/business/instructor-seeds';
import { removeDemoInstructors } from '@/lib/business/marketplace-seed';
import { prisma } from '@/lib/db';
import {
  loadPublicInstructorBySchoolSlug,
  loadPublicInstructorSeo,
} from '@/lib/seo/public-instructor';

describe('demo instructors', () => {
  beforeEach(() => {
    mockInstructorFindFirst.mockReset();
    mockInstructorFindUnique.mockReset();
    mockInstructorFindMany.mockReset();
    mockInstructorDeleteMany.mockReset();
    mockLicenseFindUnique.mockReset();
    mockBookingCount.mockReset();
    mockReviewCount.mockReset();
    mockGoogleReviewDeleteMany.mockReset();
    mockSlotDeleteMany.mockReset();
  });

  it('recognises the four boot-seeded demo instructor ids', () => {
    expect(isDemoInstructorId('instructor_erik')).toBe(true);
    expect(isDemoInstructorId('instructor_anna')).toBe(true);
    expect(isDemoInstructorId('instructor_lina')).toBe(true);
    expect(isDemoInstructorId('instructor_omar')).toBe(true);
    expect(isDemoInstructorId('412ef740-ca24-43bc-8f4f-06ba568ffc37')).toBe(false);
  });

  it('hides demo instructor profiles from public SEO lookups', async () => {
    mockInstructorFindUnique.mockResolvedValue({
      id: 'instructor_anna',
      userId: null,
      name: 'Anna Sundberg',
      city: 'Göteborg',
      bio: 'Certified B and BE instructor in Gothenburg.',
      hourlyRateSek: 600,
      categories: ['B', 'BE'],
      photoUrl: '/assets/instructors/anna.svg',
      englishSpeaking: true,
      providerRole: 'INSTRUCTOR',
      bookingMode: 'request',
    });

    await expect(loadPublicInstructorSeo('instructor_anna')).resolves.toBeNull();
    expect(mockInstructorFindUnique).not.toHaveBeenCalled();
  });

  it('returns not found for the colliding demo school slug', async () => {
    mockInstructorFindFirst.mockResolvedValue({ id: 'instructor_anna' });
    mockInstructorFindUnique.mockResolvedValue({
      id: 'instructor_anna',
      userId: null,
      name: 'Anna Sundberg',
      city: 'Göteborg',
      bio: 'Certified B and BE instructor in Gothenburg.',
      hourlyRateSek: 600,
      categories: ['B', 'BE'],
      photoUrl: '/assets/instructors/anna.svg',
      englishSpeaking: true,
      providerRole: 'INSTRUCTOR',
      bookingMode: 'request',
    });

    await expect(loadPublicInstructorBySchoolSlug('anna-sundberg-instruct')).resolves.toBeNull();
    await expect(loadPublicInstructorBySchoolSlug('erik-lindqvist-instruct')).resolves.toBeNull();
  });

  it('deletes leftover demo instructors that have no bookings or reviews', async () => {
    mockInstructorFindMany.mockResolvedValue([
      { id: 'instructor_erik' },
      { id: 'instructor_anna' },
    ]);
    mockBookingCount.mockResolvedValue(0);
    mockReviewCount.mockResolvedValue(0);
    mockGoogleReviewDeleteMany.mockResolvedValue({ count: 0 });
    mockSlotDeleteMany.mockResolvedValue({ count: 4 });
    mockInstructorDeleteMany.mockResolvedValue({ count: 2 });

    await expect(removeDemoInstructors(prisma)).resolves.toEqual({ removed: 2, skipped: 0 });
    expect(mockInstructorDeleteMany).toHaveBeenCalledWith({
      where: { id: { in: ['instructor_erik', 'instructor_anna'] } },
    });
  });
});

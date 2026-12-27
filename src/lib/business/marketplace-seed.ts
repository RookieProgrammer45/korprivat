// Demo availability slots used to be written on boot so the booking form
// had something to click. Production no longer seeds those rows.

import type { PrismaClient } from '@prisma/client';
import { DEMO_INSTRUCTOR_IDS } from '@/lib/business/instructor-seeds';

const SLOT_DURATION_MINUTES = 60;
const WEEKDAYS_AHEAD = 5;
const SLOT_HOURS_UTC = [8, 12] as const;

export type DemoAvailabilitySlot = {
  instructorId: string;
  startsAt: Date;
  endsAt: Date;
  durationMinutes: number;
};

export function buildDemoAvailabilitySlots(
  instructorIds: readonly string[],
  now = new Date(),
): DemoAvailabilitySlot[] {
  const slots: DemoAvailabilitySlot[] = [];
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));

  let weekdays = 0;
  while (weekdays < WEEKDAYS_AHEAD) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      for (const hour of SLOT_HOURS_UTC) {
        for (const instructorId of instructorIds) {
          const startsAt = new Date(
            Date.UTC(
              cursor.getUTCFullYear(),
              cursor.getUTCMonth(),
              cursor.getUTCDate(),
              hour,
              0,
              0,
            ),
          );
          if (startsAt.getTime() <= now.getTime()) continue;
          slots.push({
            instructorId,
            startsAt,
            endsAt: new Date(startsAt.getTime() + SLOT_DURATION_MINUTES * 60_000),
            durationMinutes: SLOT_DURATION_MINUTES,
          });
        }
      }
      weekdays += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return slots;
}

export async function removeDemoInstructors(
  prisma: PrismaClient,
): Promise<{ removed: number; skipped: number }> {
  const existing = await prisma.instructor.findMany({
    where: { id: { in: [...DEMO_INSTRUCTOR_IDS] } },
    select: { id: true },
  });
  if (existing.length === 0) return { removed: 0, skipped: 0 };

  const removable: string[] = [];
  let skipped = 0;
  for (const row of existing) {
    const [bookings, reviews] = await Promise.all([
      prisma.booking.count({ where: { instructorId: row.id } }),
      prisma.review.count({ where: { instructorId: row.id } }),
    ]);
    if (bookings > 0 || reviews > 0) {
      skipped += 1;
      continue;
    }
    removable.push(row.id);
  }

  if (removable.length === 0) return { removed: 0, skipped };

  await prisma.googleReview.deleteMany({ where: { instructorId: { in: removable } } });
  await prisma.availabilitySlot.deleteMany({ where: { instructorId: { in: removable } } });
  const deleted = await prisma.instructor.deleteMany({ where: { id: { in: removable } } });
  return { removed: deleted.count, skipped };
}

export async function seedMarketplace(prisma: PrismaClient): Promise<{
  instructors: number;
  slots: number;
}> {
  await removeDemoInstructors(prisma);
  return { instructors: 0, slots: 0 };
}

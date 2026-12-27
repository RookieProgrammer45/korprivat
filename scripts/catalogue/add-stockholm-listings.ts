/**
 * Insert the missing Stockholm city catalogue listings.
 * Idempotent on listing id and on name+city. Does not send mail.
 *
 *   pnpm tsx scripts/catalogue/add-stockholm-listings.ts
 */
import { PrismaClient } from '@prisma/client';
import { STOCKHOLM_ADDED_LISTINGS } from '../../src/lib/discovery/stockholm-added-listings';

const CATALOGUE_LICENSE_URL =
  'https://bkay62vocyembq8d.public.blob.vercel-storage.com/licenses/1791029786151-teacher-license-walk.png';

const prisma = new PrismaClient();

async function ensureListing(row: (typeof STOCKHOLM_ADDED_LISTINGS)[number]): Promise<string> {
  const existing = await prisma.instructor.findFirst({
    where: {
      OR: [{ id: row.id }, { name: row.name, city: row.city }],
    },
    select: { id: true, userId: true },
  });
  if (existing) return `exists ${existing.id} ${row.name}`;

  const userId = crypto.randomUUID();
  const now = new Date();
  const email = `katalog-${row.id.slice(0, 8)}@drivelinkup.com`;

  await prisma.$transaction(async (tx) => {
    await tx.user.create({
      data: {
        id: userId,
        name: row.name,
        email,
        emailVerified: false,
        role: 'user',
        createdAt: now,
        updatedAt: now,
      },
    });
    await tx.userProfile.create({
      data: {
        userId,
        role: 'INSTRUCTOR',
        signupPath: 'SCHOOL',
        city: row.city,
        schoolName: row.name,
      },
    });
    await tx.instructorLicense.create({
      data: {
        userId,
        fileKey: `licenses/seed_catalog_${row.id.slice(0, 8)}.png`,
        fileUrl: CATALOGUE_LICENSE_URL,
        fileMime: 'image/png',
        fileSizeBytes: 70,
        attestation: true,
        status: 'VERIFIED',
        submittedAt: now,
        verifiedAt: now,
        verifiedByEmail: 'frank@drivelinkup.com',
      },
    });
    await tx.instructor.create({
      data: {
        id: row.id,
        name: row.name,
        city: row.city,
        serviceArea: row.city,
        categories: ['B'],
        hourlyRateSek: 0,
        bio: row.bio,
        photoUrl: '',
        email: row.email,
        userId,
        providerRole: 'SCHOOL',
        bookingMode: 'contact',
        cancellationPolicyTier: 'flexible',
      },
    });
  });

  return `created ${row.id} ${row.name}`;
}

async function main() {
  for (const row of STOCKHOLM_ADDED_LISTINGS) {
    const result = await ensureListing(row);
    process.stdout.write(`${result}\n`);
  }
}

main()
  .catch((err: unknown) => {
    process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });

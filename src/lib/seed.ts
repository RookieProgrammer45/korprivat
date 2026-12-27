//
// seed() runs once when the server boots (via src/instrumentation.ts), on the
// Node server, AFTER the schema is applied. It removes leftover demo instructor
// rows. It does not create placeholder listings.
//
// RULES — this runs on EVERY deploy/boot, possibly more than once, possibly on more
// than one instance at the same time:
//   1. Make every write IDEMPOTENT — upsert (`where` + `create` + `update`) or
//      `createMany({ ..., skipDuplicates: true })`, NEVER a bare `create`/`insert`.
//   2. Keep it fast and small — it runs before the server serves traffic.
//   3. NOT for recurring work (that's a scheduled cron) or per-user/
//      request-time logic (that's an /api route handler). There is no request here.
export async function seed(): Promise<void> {
  const { prisma } = await import('@/lib/db');
  const { seedMarketplace } = await import('@/lib/business/marketplace-seed');
  await seedMarketplace(prisma);
}

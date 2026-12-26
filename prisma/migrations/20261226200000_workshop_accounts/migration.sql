-- A car workshop can hold its own account, beside a driving school.
-- Role is a Postgres enum, so the new value is added explicitly.
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'WORKSHOP';

-- Which catalogue an organization belongs to. Existing rows are driving
-- schools, so the default backfills them.
ALTER TABLE "Organization"
  ADD COLUMN IF NOT EXISTS "businessType" TEXT NOT NULL DEFAULT 'DRIVING_SCHOOL';

-- The workshop dashboard looks its organization up by type.
CREATE INDEX IF NOT EXISTS "Organization_businessType_idx"
  ON "Organization" ("businessType");

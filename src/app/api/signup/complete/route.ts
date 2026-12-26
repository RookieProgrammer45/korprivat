import 'server-only';
import { NextResponse } from 'next/server';
import { confirmedPhotoUrl } from '@/lib/business/photo-verification';
import { HANDLEDARE_TERMS_VERSION } from '@/lib/contracts/clickwrap';
import { SignupComplete, SignupCompleteResponse } from '@/lib/contracts/signup';
import { prisma } from '@/lib/db';
import { completeSignupHandshake } from '@/lib/email/onboarding';
import { requireAuth } from '@/lib/require-auth';
import { ensureSchoolSignupComplete, resolveStoredLearnerState } from '@/lib/signup-resume';
import { stateToRoute } from '@/lib/verification/state';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let user: Awaited<ReturnType<typeof requireAuth>>;
  try {
    user = await requireAuth(req);
  } catch (response) {
    return response as Response;
  }
  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ errors: { form: 'Invalid JSON body' } }, { status: 400 });
  }
  const parsed = SignupComplete.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ errors: { next: 'Invalid redirect path.' } }, { status: 400 });
  const profile = await prisma.userProfile.findUnique({
    where: { userId: user.id },
    select: {
      role: true,
      dateOfBirth: true,
      signupPath: true,
      schoolName: true,
      organizationNumber: true,
      city: true,
    },
  });
  const role =
    profile?.role === 'INSTRUCTOR' || profile?.role === 'HANDLEDARE' ? profile.role : 'STUDENT';

  // Business paths (school or workshop): create Organization + OWNER
  // Membership, skip Didit / stateToRoute.
  if (profile?.signupPath === 'SCHOOL' || profile?.signupPath === 'WORKSHOP') {
    const school = await ensureSchoolSignupComplete({
      id: user.id,
      email: user.email,
      name: user.name,
      next: parsed.data.next,
    });
    if (!school.ok) {
      if (school.reason === 'missing_fields') {
        return NextResponse.json(
          {
            errors: {
              schoolName: !profile.schoolName?.trim() ? 'School name is required.' : undefined,
              organizationNumber: !profile.organizationNumber?.trim()
                ? 'Organisation number is required.'
                : undefined,
            },
          },
          { status: 400 },
        );
      }
      if (school.reason === 'org_conflict') {
        return NextResponse.json({ error: 'org_exists' }, { status: 409 });
      }
      return NextResponse.json({ error: 'school_complete_failed' }, { status: 500 });
    }
    return NextResponse.json(
      SignupCompleteResponse.parse({
        ok: true,
        next: school.next,
        to: school.next,
      }),
    );
  }

  // School listings need a confirmed photo before the wizard can finish.
  // Learners and handledare can complete signup and add a photo later on /profile.
  if (role === 'INSTRUCTOR' && !(await confirmedPhotoUrl(user.id))) {
    return NextResponse.json({ errors: { photo: 'photo_confirmation_required' } }, { status: 409 });
  }
  if (role === 'INSTRUCTOR') {
    const license = await prisma.instructorLicense.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!license)
      return NextResponse.json({ errors: { license: 'license_required' } }, { status: 409 });
  }
  if (role === 'HANDLEDARE') {
    const clickwrap = await prisma.clickwrapAcceptance.findUnique({
      where: { userId: user.id },
      select: { termsVersion: true },
    });
    if (clickwrap?.termsVersion !== HANDLEDARE_TERMS_VERSION) {
      return NextResponse.json({ errors: { clickwrap: 'clickwrap_required' } }, { status: 409 });
    }
  }
  const result = await completeSignupHandshake({
    userId: user.id,
    email: user.email,
    name: user.name,
    requestedRole: role,
  });
  // Learners: verification soft-gate via stateToRoute.
  // Instructors / handledare: handshake dashboardPath (maps role →
  // /dashboard/instructor|handledare). No /onboarding/instructor route exists.
  // Prefer an explicit same-origin `next` (booking resume, invite, etc.)
  // over the Didit soft-gate so demand-side auth does not drop context.
  const destination =
    role === 'STUDENT'
      ? (parsed.data.next ?? stateToRoute(resolveStoredLearnerState(profile?.dateOfBirth ?? null)))
      : (parsed.data.next ?? result.dashboardPath);
  return NextResponse.json(
    SignupCompleteResponse.parse({ ok: true, next: destination, to: destination }),
  );
}

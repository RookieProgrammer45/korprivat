import type { MarketplaceRole } from '@/lib/contracts/clickwrap';

/** Visual identity for dashboard chrome (badge + header title). */
export type DashboardShellRole = 'learner' | 'instructor' | 'school' | 'workshop' | 'admin';

/**
 * Derive shell chrome role. Membership wins over profile; providers share
 * instructor chrome; admin is last among non-school users.
 */
export function deriveDashboardShellRole(input: {
  isSchoolOwner: boolean;
  role: MarketplaceRole;
  isAdmin: boolean;
}): DashboardShellRole {
  // A workshop owner holds an OWNER Membership too, so the role is checked
  // before the membership flag: a workshop must not read as a school.
  if (input.role === 'WORKSHOP') return 'workshop';
  if (input.isSchoolOwner || input.role === 'SCHOOL') return 'school';
  if (input.role === 'INSTRUCTOR' || input.role === 'HANDLEDARE') return 'instructor';
  if (input.isAdmin) return 'admin';
  return 'learner';
}

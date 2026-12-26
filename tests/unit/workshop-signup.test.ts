import { describe, expect, it } from 'vitest';
import { businessTypeForSignupPath, roleForSignupPath } from '@/lib/signup-eligibility';

describe('workshop signup path', () => {
  it('persists the WORKSHOP role, not a learner or school role', () => {
    expect(roleForSignupPath('WORKSHOP')).toBe('WORKSHOP');
    expect(roleForSignupPath('SCHOOL')).toBe('SCHOOL');
    expect(roleForSignupPath('LEARNER')).toBe('STUDENT');
  });

  it('puts the organisation in the workshop catalogue', () => {
    expect(businessTypeForSignupPath('WORKSHOP')).toBe('WORKSHOP');
    expect(businessTypeForSignupPath('SCHOOL')).toBe('DRIVING_SCHOOL');
  });

  it('does not treat a learner as a business', () => {
    expect(businessTypeForSignupPath('LEARNER')).toBeNull();
    expect(businessTypeForSignupPath('INSTRUCTOR')).toBeNull();
  });
});

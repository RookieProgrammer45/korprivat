//
// Server Component: reads `?next` server-side so a better-auth deep-link from
// the dashboard guard lands the user back where they came from after sign-in.
//
// The layout mirrors /signup: one narrow column, a display title at the same
// size and weight, the same supporting line, and the same switch link at the
// foot. Sign-in used to hide its heading behind a caption and a rotating
// marquee with a decorative carousel beside it, which made the two halves of
// the auth flow look like different products.
//
// Below the form, a business that wants to be listed writes in. Accounts are
// for learners, so the button opens the contact form and a person adds the
// listing by hand.

import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AnimatedTitle } from '@/components/custom/animated-title';
import { AuthShell } from '@/components/custom/auth-shell';
import { SignInForm } from '@/components/custom/sign-in-form';
import { sanitizeNext, signupHrefWithNext } from '@/lib/auth-next';
import { getListedHref } from '@/lib/contact/claim-listing';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.signIn');
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: { canonical: '/login' },
    robots: { index: false, follow: false },
  };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const t = await getTranslations('auth.signIn');
  const params = await searchParams;
  const next = sanitizeNext(params.next);

  return (
    <AuthShell
      footer={
        <>
          {t('switchToSignupLead')}{' '}
          <Link
            href={signupHrefWithNext(next)}
            className="font-medium text-brand-600 underline-offset-2 transition-colors hover:text-brand-700 hover:underline dark:text-brand-400"
          >
            {t('switchToSignup')}
          </Link>
        </>
      }
    >
      <div className="grid gap-8">
        <div className="grid gap-2">
          <AnimatedTitle
            text={t('title')}
            className="font-display text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
          />
          <p className="text-pretty text-body text-muted-foreground">{t('subtitle')}</p>
        </div>
        <SignInForm next={next} />

        {/* Accounts are for learners. A business is listed by hand, so this
            opens the contact form rather than creating an account. */}
        <div className="grid gap-3 border-t border-border pt-6">
          <p className="text-small font-medium text-foreground">{t('ownerTitle')}</p>
          <p className="text-small text-muted-foreground">{t('ownerBody')}</p>
          <Link
            href={getListedHref()}
            className="auth-path-option flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-brand-400 hover:bg-brand-50/60 dark:hover:bg-brand-950/40"
          >
            {t('getListed')}
            <span aria-hidden>→</span>
          </Link>
          <p className="text-small text-muted-foreground">{t('getListedNote')}</p>
        </div>
      </div>
    </AuthShell>
  );
}

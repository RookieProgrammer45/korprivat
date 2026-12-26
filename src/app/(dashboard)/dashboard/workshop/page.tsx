//
// Workshop dashboard. A workshop appears in the mapped car-workshop catalogue
// (data/workshops/<CC>.json), not in the driving-school directory, so this
// page carries the details a workshop owns: who it is, where it is, and what it
// does. There are no instructors, no bookings and no payouts here — a workshop
// is a listing, not a booking surface.

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { requireDashboardSession } from '@/lib/dashboard-guard';
import { listMembershipsForUser } from '@/lib/orgs/service';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('dashboardWorkshop');
  return {
    title: t('title'),
    alternates: { canonical: '/dashboard/workshop' },
    robots: { index: false, follow: false },
  };
}

function verificationLabel(
  state: string,
  t: Awaited<ReturnType<typeof getTranslations<'dashboardWorkshop'>>>,
): string {
  if (state === 'APPROVED') return t('verificationApproved');
  if (state === 'PENDING') return t('verificationPending');
  return t('verificationDraft');
}

export default async function WorkshopDashboardPage() {
  const session = await requireDashboardSession('/dashboard/workshop');
  const memberships = await listMembershipsForUser(session.userId, { onlyActive: true });
  const membership = memberships.find((m) => m.role === 'OWNER' || m.role === 'STAFF');
  if (!membership) {
    redirect('/for-skolor');
  }
  const org = membership.organization;
  const t = await getTranslations('dashboardWorkshop');
  const isOwner = membership.role === 'OWNER';
  const detailsComplete = Boolean(org.address?.trim() && org.city?.trim());

  return (
    <section className="grid gap-6">
      <header className="grid gap-3">
        <p className="text-eyebrow text-muted-foreground">{t('eyebrow')}</p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-h2 leading-tight tracking-tight text-foreground">
            {t('welcome', { name: org.name })}
          </h1>
          <Badge variant={org.verificationState === 'APPROVED' ? 'default' : 'secondary'}>
            {verificationLabel(org.verificationState, t)}
          </Badge>
        </div>
        <p className="max-w-2xl text-body text-muted-foreground">{t('intro')}</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="grid gap-3 p-6">
            <h2 className="font-display text-h3 tracking-tight text-foreground">
              {t('detailsTitle')}
            </h2>
            <dl className="grid gap-2 text-small">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t('fieldName')}</dt>
                <dd className="text-right text-foreground">{org.name}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t('fieldOrgNumber')}</dt>
                <dd className="text-right text-foreground">{org.organizationNumber}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t('fieldCity')}</dt>
                <dd className="text-right text-foreground">{org.city?.trim() || t('missing')}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t('fieldAddress')}</dt>
                <dd className="text-right text-foreground">
                  {org.address?.trim() || t('missing')}
                </dd>
              </div>
            </dl>
            {!detailsComplete ? (
              <p className="border-t border-border pt-3 text-small text-muted-foreground">
                {t('detailsIncomplete')}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="grid gap-3 p-6">
            <h2 className="font-display text-h3 tracking-tight text-foreground">
              {t('catalogueTitle')}
            </h2>
            <p className="text-small leading-relaxed text-muted-foreground">{t('catalogueBody')}</p>
            <p className="border-t border-border pt-3 text-small text-foreground">
              {t('catalogueExpectation')}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-6">
          <h2 className="font-display text-h3 tracking-tight text-foreground">
            {t('servicesTitle')}
          </h2>
          <p className="text-small leading-relaxed text-muted-foreground">{t('servicesBody')}</p>
          {isOwner ? null : (
            <p className="border-t border-border pt-3 text-small text-muted-foreground">
              {t('staffNote')}
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

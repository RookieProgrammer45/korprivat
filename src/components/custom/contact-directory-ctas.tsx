//
// Two brand-tinted buttons that give visitors a fast-path off the contact
// flow when they only came here to browse the directory (footer "Browse
// instructors" link, deep-link from blog CTAs, etc.). The Stockholm count
// is the same public listing count as the Stockholm catalogue page.

import { getTranslations } from 'next-intl/server';
import { LocaleLink as Link } from '@/components/locale-link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export async function ContactDirectoryCtas({ stockholmCount }: { stockholmCount: number }) {
  const t = await getTranslations('landing.contactPage.cta');

  return (
    <Card className="surface-panel w-full min-w-0 border-border bg-card shadow-sm">
      <CardContent className="flex w-full min-w-0 flex-col gap-5 p-4 sm:p-8">
        <p className="min-w-0 break-words text-eyebrow">{t('eyebrow')}</p>
        <div className="flex w-full min-w-0 flex-col gap-4 sm:flex-row sm:items-stretch">
          <Button
            asChild
            size="lg"
            className="h-auto w-full min-w-0 max-w-full justify-start whitespace-normal py-3 shadow-sm sm:flex-1"
          >
            <Link href="/locations/se/stockholm" className="flex w-full min-w-0">
              <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left whitespace-normal break-words">
                <span className="min-w-0 max-w-full break-words whitespace-normal font-display text-base font-semibold">
                  {t('browseStockholmTitle')}
                </span>
                <span className="min-w-0 max-w-full break-words whitespace-normal text-small font-medium text-primary-foreground/85">
                  {t('browseStockholmSubtitle', { count: stockholmCount })}
                </span>
              </span>
              <span aria-hidden className="ml-auto shrink-0">
                →
              </span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-auto w-full min-w-0 max-w-full justify-start whitespace-normal border-brand-500/40 py-3 text-brand-700 hover:bg-brand-100 hover:text-brand-700 dark:bg-brand-900 dark:text-brand-300 dark:hover:bg-brand-800 sm:flex-1"
          >
            <Link href="/locations" className="flex w-full min-w-0">
              <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left whitespace-normal break-words">
                <span className="min-w-0 max-w-full break-words whitespace-normal font-display text-base font-semibold">
                  {t('browseAllTitle')}
                </span>
                <span className="min-w-0 max-w-full break-words whitespace-normal text-small font-medium text-muted-foreground">
                  {t('browseAllSubtitle')}
                </span>
              </span>
              <span aria-hidden className="ml-auto shrink-0">
                →
              </span>
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

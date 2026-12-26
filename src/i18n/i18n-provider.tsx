// AppProviders (keep that a server component, no 'use client'). See AGENT.md step 5.
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import type { ReactNode } from 'react';
import { SHELL_NAMESPACES } from '@/i18n/client-namespaces';
import { pickMessages } from '@/i18n/route-messages';

export async function I18nProvider({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  // Shell text only. Each route's layout adds the sections its own pages need.
  const messages = pickMessages(await getMessages(), SHELL_NAMESPACES);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}

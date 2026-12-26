'use client';

import { type AbstractIntlMessages, NextIntlClientProvider, useMessages } from 'next-intl';
import { type ReactNode, useMemo } from 'react';

/**
 * Adds sections to the ones a parent already sent. A nested provider replaces
 * its parent's messages, so without the merge a page would lose the menu text.
 */
export function MergeMessages({
  locale,
  messages,
  children,
}: {
  /** Required: a nested client provider does not take it from its parent. */
  locale: string;
  messages: AbstractIntlMessages;
  children: ReactNode;
}) {
  const parent = useMessages();
  const merged = useMemo(() => ({ ...parent, ...messages }), [parent, messages]);
  return (
    <NextIntlClientProvider locale={locale} messages={merged}>
      {children}
    </NextIntlClientProvider>
  );
}

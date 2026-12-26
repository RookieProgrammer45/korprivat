import type { AbstractIntlMessages } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import type { ReactNode } from 'react';
import { type MessageRoute, ROUTE_NAMESPACES } from '@/i18n/client-namespaces';
import { MergeMessages } from '@/i18n/merge-messages';

/** Sends one route's message sections to the browser. Used by that route's layout. */
export async function RouteMessages({
  route,
  children,
}: {
  route: MessageRoute;
  children: ReactNode;
}) {
  const messages: AbstractIntlMessages = await getMessages();
  const locale = await getLocale();
  const wanted: readonly string[] | 'all' = ROUTE_NAMESPACES[route];
  return (
    <MergeMessages
      locale={locale}
      messages={wanted === 'all' ? messages : pickMessages(messages, wanted)}
    >
      {children}
    </MergeMessages>
  );
}

export function pickMessages(
  messages: AbstractIntlMessages,
  namespaces: readonly string[],
): AbstractIntlMessages {
  return Object.fromEntries(
    namespaces.flatMap((name) => {
      const section = messages[name];
      return section === undefined ? [] : [[name, section]];
    }),
  );
}

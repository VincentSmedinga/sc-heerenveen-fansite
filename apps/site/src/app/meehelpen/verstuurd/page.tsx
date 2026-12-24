import type { Metadata } from 'next'

import { Heading, Link, Page, Text } from '@fansite/design-system'

import { findHelpPage } from '#src/help-page'
import { helpRouteOf } from '#src/help-routes'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { index: false }, title: 'Bedankt voor je hulp' }

// Where the form Help mee leads when the message is sent. The visitor arrives with a new page
// load, so reloading sends nothing. The link back is checked again, like the page itself.
export default async function HelpSentPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string | string[] }>
}) {
  const page = await findHelpPage((await searchParams).pagina)
  const route = page === undefined ? undefined : helpRouteOf(page.path)
  const named = page?.name !== undefined && route !== undefined && route.kind !== 'article'

  return (
    <Page.Main>
      <Page.Cell>
        <Heading level={1}>Bedankt voor je hulp</Heading>
        <Text appearance="intro">We lezen je bericht. Voor we iets op de site zetten, kijken we het na.</Text>
        <Text>
          Terug naar{' '}
          <Link href={page?.path ?? '/'}>
            {page === undefined ? 'de homepage' : named ? `de pagina over ${page.name}` : 'de pagina'}
          </Link>
          .
        </Text>
      </Page.Cell>
    </Page.Main>
  )
}

import type { Metadata } from 'next'

import { Heading, Link, Page, Text } from '@fansite/design-system'

import { findHelpPage } from '#src/help-page'
import { urlOf } from '#src/metadata'

import { HelpForm } from './HelpForm'

// Render on each request: the page of the message comes from the address.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { index: false }, title: 'Help mee' }

// The short form to tell the editors something about a page, from the line above the footer
// (#2537). `?pagina=` is the path of that page; anything that is not one of our pages is
// ignored. The message is mailed to the editors and kept for them in Beheer (issue 2579).
export default async function HelpPage({ searchParams }: { searchParams: Promise<{ pagina?: string | string[] }> }) {
  const page = await findHelpPage((await searchParams).pagina)

  return (
    <Page.Main>
      <Page.Cell>
        <Heading level={1}>Help mee</Heading>
        <Text appearance="intro">
          Samen weten we meer. Heb je een verhaal, een naam, een datum of een verbetering? Vertel het ons.
        </Text>
        {page === undefined ? null : (
          <Text>
            Je bericht gaat over: <Link href={page.path}>{page.name ?? urlOf(page.path)}</Link>.
          </Text>
        )}
        <Text>
          Wat we met je gegevens doen, lees je bij <Link href="/privacy">Privacy</Link>.
        </Text>
        <HelpForm page={page && { address: urlOf(page.path), name: page.name ?? urlOf(page.path), path: page.path }} />
      </Page.Cell>
    </Page.Main>
  )
}

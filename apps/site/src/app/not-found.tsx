import type { Metadata } from 'next'

import { Heading, Page, Text } from '@fansite/design-system'

import { NotFoundTitle } from '../NotFoundTitle'

const title = 'Pagina niet gevonden'

export const metadata: Metadata = { title }

// Replaces the English 404 page of Next.js, so all text on the site is Dutch.
export default function NotFound() {
  return (
    <Page.Main>
      <Page.Cell>
        <Heading level={1}>{title}</Heading>
        <Text appearance="intro">Deze pagina bestaat niet.</Text>
        {/* public/stats.js doesn't count this page (#2371), and it has no Help mee (#2537). */}
        <Text as="span" data-hf-no-invitation data-uncounted hidden />
        <NotFoundTitle title={title} />
      </Page.Cell>
    </Page.Main>
  )
}

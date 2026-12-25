import type { Metadata } from 'next'

import { Heading, Link, Page, Text } from '@fansite/design-system'

import { subjectFromParam } from '#src/contact-message'
import { pageMetadata } from '#src/metadata'

import { ContactForm } from './ContactForm'

// Render on each request: the canonical URL and the Open Graph address come from SITE_ENV,
// which the build doesn't know.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata('/contact', 'Contact')

// The form to write to the editors, for visitors, publishers and journalists. The message is
// mailed to the editors and kept for them in Beheer (issue 2579). `?onderwerp=` chooses the
// subject beforehand, for a link from another page (the card "Mis je een bron?" on /bronnen);
// an unknown value is ignored.
export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ onderwerp?: string | string[] }>
}) {
  const subject = subjectFromParam((await searchParams).onderwerp)

  return (
    <Page.Main>
      <Page.Cell>
        <Heading level={1}>Contact</Heading>
        <Text appearance="intro">
          Stel je vraag, meld een fout of vraag ons een bericht weg te halen: we antwoorden per mail.
        </Text>
        <Text>
          Wat we met je gegevens doen, lees je bij <Link href="/privacy">Privacy</Link>.
        </Text>
        <ContactForm subject={subject} />
      </Page.Cell>
    </Page.Main>
  )
}

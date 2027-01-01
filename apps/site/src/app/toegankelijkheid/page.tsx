import type { Metadata } from 'next'

import { Card, Heading, Link, List, Page, Text, Time } from '@fansite/design-system'

import { pageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'
import { dateOf } from '#src/updates'

// Render on each request: the canonical URL and the Open Graph address come from SITE_ENV,
// which the build doesn't know.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata('/toegankelijkheid', 'Toegankelijkheid')

// The day the statement was drawn up or last updated, as YYYY-MM-DD. Change it here whenever
// the text changes.
const statementDate = '2027-01-01'

// The statement stands in the wide column. The card with what we do in practice stands in the
// narrow one, beside it on a wide screen and after it on a phone.
const areas = pageAreas({ after: ['side'], main: ['belofte', 'doen', 'contact', 'nagekeken'] })

// A short statement that promises only what has been checked. When what we check or find
// changes, this text changes with it, in the same pull request. The card follows
// docs/toegankelijkheid.md too: each example in it comes from that document or from a check
// in CI, so it changes when they do.
export default function AccessibilityPage() {
  return (
    <Page.Main areas={areas}>
      <Page.Cell area="head">
        <Heading level={1}>Toegankelijkheid</Heading>
      </Page.Cell>
      <Page.Cell area="belofte">
        <Heading anchor id="belofte" level={2}>
          Wat we beloven
        </Heading>
        <Text appearance="intro">
          We streven naar WCAG 2.2, niveau AA. De sites waar onze koppen naartoe linken, de artikelen van de bronnen en
          het forum zijn niet van ons. Ze vallen niet onder deze verklaring.
        </Text>
      </Page.Cell>
      <Page.Cell area="doen">
        <Heading anchor id="wat-we-doen" level={2}>
          Wat we al doen
        </Heading>
        <Text>
          We vinden toegankelijkheid belangrijk. Alles wat we toevoegen, maken we vanaf het begin toegankelijk. Lopende
          tekst haalt een contrast van 7:1, je ziet altijd waar de focus staat en knoppen zijn minstens 44 pixels hoog.
          Wat nog niet goed is: in sommige grafieken is kleur nog het enige verschil. De cijfers van grafieken staan ook
          als tekst.
        </Text>
      </Page.Cell>
      <Page.Cell area="contact">
        <Heading anchor id="contact" level={2}>
          Hoe je ons bereikt
        </Heading>
        <Text>
          Heb je last van iets op de site? Schrijf ons met <Link href="/contact">het contactformulier</Link>. Zeg erbij
          om welke pagina het gaat en welke browser of welk hulpmiddel je gebruikt. We pakken een melding zo snel
          mogelijk op.
        </Text>
      </Page.Cell>
      <Page.Cell area="nagekeken">
        <Heading anchor id="nagekeken" level={2}>
          Wanneer we het nakeken
        </Heading>
        <Text>
          We stelden deze verklaring op <Time dateTime={statementDate}>{dateOf({ date: statementDate })}</Time>. We
          werken haar bij als er iets verandert.
        </Text>
        <Text>
          Op 1 januari 2027 keken we de openbare pagina’s na op toetsenbord, koppen, linknamen, formulieren, contrast,
          zoom, tekstafstand, beweging en taal. Nog niet met een schermlezer.
        </Text>
      </Page.Cell>
      <Page.Section area="side" aria-label="Wat we in de praktijk doen">
        <Card aria-labelledby="zo-testen-we" surface="soft">
          <Heading id="zo-testen-we" level={2}>
            Zo testen we
          </Heading>
          <List role="list">
            <List.Item>Een programma controleert elke pagina, in licht en donker.</List.Item>
            <List.Item>We meten het contrast van tekst en achtergrond.</List.Item>
            <List.Item>
              We kijken of een pagina op een smal scherm van 320 pixels breed niet zijwaarts schuift, ook met tekst op
              200%.
            </List.Item>
            <List.Item>We letten op tekst die met grote letters wegvalt.</List.Item>
            <List.Item>Een programma drukt op Tab en kijkt of je bij elke link en knop komt.</List.Item>
          </List>
        </Card>
      </Page.Section>
    </Page.Main>
  )
}

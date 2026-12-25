import type { Metadata } from 'next'

import { Card, Heading, Link, List, Page, Strong, Text } from '@fansite/design-system'

import { email } from '#src/contact'
import { pageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'

// Render on each request: the canonical URL and the Open Graph address come from SITE_ENV,
// which the build doesn't know.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata('/over-ons', 'Over ons')

const EmailLink = () => (
  <Link href={`mailto:${email}`} icon="envelope">
    {email}
  </Link>
)

// Who we are, what we stand for in a short list and where to read more. In the sidebar: where
// the data comes from and what can go wrong with it, and how to put the site on the Home
// Screen. What we do with data is on its own page, Privacy.
export default function AboutPage() {
  return (
    <>
      <Page.Main areas={pageAreas({ after: ['side'] })}>
        <Page.Cell area="head">
          <Heading level={1}>Over ons</Heading>
        </Page.Cell>
        <Page.Cell area="main">
          <Heading anchor id="wie-we-zijn" level={2}>
            Wie we zijn
          </Heading>
          <Text appearance="intro">
            De sc Heerenveen Fansite zet de koppen over sc Heerenveen op één plek, met de wedstrijden en de spelers
            erbij.
          </Text>
          <Text>
            Vincent Smedinga begon de site in 1997. In die jaren hielpen veel mensen mee, aan de site en aan het forum,
            en ook nu weer. De laatste versie liep tot 2006, en in 2026 is de site terug. Bij de site hoort ook{' '}
            <Link href="https://forum.heerenveen.org" icon="external-link">
              ons forum
            </Link>
            , waar fans met elkaar praten.
          </Text>
          <Heading anchor id="waar-we-voor-staan" level={2}>
            Waar we voor staan
          </Heading>
          <List loose>
            <List.Item>
              <Strong>Voor en door fans.</Strong> We doen dit voor niks, omdat we het leuk vinden. Geen advertenties,
              geen abonnementen en geen cookies die je volgen.
            </List.Item>
            <List.Item>
              <Strong>Het verhaal lees je bij de schrijver.</Strong> We tonen de kop, de link en de naam van de bron. We
              kopiëren en plakken niks.
            </List.Item>
            <List.Item>
              <Strong>De hele geschiedenis telt.</Strong> Niet alleen de finale, ook die ene invalbeurt in 1998. Weet
              jij meer? <Link href="/meehelpen">Help gerust mee</Link>.
            </List.Item>
            <List.Item>
              <Strong>Iedereen moet erbij kunnen.</Strong> Ook als je grote letters, duidelijk contrast, een toetsenbord
              of een schermlezer gebruikt.
            </List.Item>
            <List.Item>
              <Strong>We zijn open over hoe we het doen.</Strong> AI helpt ons bouwen en schrijven, wij kiezen wat erop
              komt. Een fout? Zeg het, dan zoeken we het uit.
            </List.Item>
          </List>
          <Heading anchor id="goed-om-te-weten" level={2}>
            Goed om te weten
          </Heading>
          <Text>
            Welke media we volgen, lees je bij <Link href="/bronnen">Onze bronnen</Link>. Wat we met je gegevens doen,
            lees je bij <Link href="/privacy">Privacy</Link>.
          </Text>
          <Text>
            Ben je uitgever en wil je dat we iets veranderen of weghalen? Vul het formulier bij{' '}
            <Link href="/contact">Contact</Link> in, of mail naar <EmailLink />. We pakken je verzoek zo snel mogelijk
            op.
          </Text>
        </Page.Cell>
        <Page.Section area="side" aria-label="Over de gegevens">
          <Card aria-labelledby="gegevens" surface="soft">
            <Heading anchor appearance={3} id="gegevens" level={2}>
              Waar de gegevens vandaan komen
            </Heading>
            <Heading appearance={4} level={3}>
              Nieuws
            </Heading>
            <Text>
              De importer, een programma, haalt regelmatig de feeds op. Bij sommige bronnen kiest een filter de koppen
              over sc Heerenveen, rond een wedstrijd ook over de tegenstander. Het mist soms een kop of laat er een te
              veel staan.
            </Text>
            <Heading appearance={4} level={3}>
              Wedstrijden en stand
            </Heading>
            <Text>
              Uitslagen, doelpunten en stand komen van de{' '}
              <Link href="/bronnen#wedstrijden-en-spelers">Nederlandse Wikipedia</Link> (CC BY-SA 4.0). We lezen haar
              hoogstens één keer per uur, dus een uitslag kan achterlopen. Namen staan zoals Wikipedia ze schrijft, soms
              anders dan bij de club.
            </Text>
            <Heading appearance={4} level={3}>
              Forum en podcasts
            </Heading>
            <Text>Discussies komen van ons forum, afleveringen uit de podcastfeeds.</Text>
            <Heading appearance={4} level={3}>
              Een fout?
            </Heading>
            <Text>
              Meld hem via <Link href="/contact">Contact</Link>. Staat hij ook op Wikipedia, verbeter hem dan daar.
            </Text>
          </Card>
          <Card aria-labelledby="als-app" surface="soft">
            <Heading anchor appearance={3} id="als-app" level={2}>
              Als app op je startscherm
            </Heading>
            <Text>Zo open je de Fansite voortaan met één tik.</Text>
            <Text>
              Op Android: tik op het menu met de drie puntjes, kies Toevoegen aan startscherm en tik op Toevoegen.
            </Text>
            <Text>Op een iPhone: tik op Deel, kies Zet op beginscherm en tik op Voeg toe.</Text>
          </Card>
        </Page.Section>
      </Page.Main>
    </>
  )
}

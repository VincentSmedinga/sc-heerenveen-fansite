import type { ReactNode } from 'react'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { CardLink } from '../card-link/CardLink'
import { Heading } from '../heading/Heading'
import { Strong } from '../strong/Strong'
import { Text } from '../text/Text'
import { Card, type CardGame } from './Card'
import { CardStrip, cardStripTones } from './CardStrip'

// The type of the props as the table of controls shows it: the compiler gives `unknown[number]`
// for the lists.
const union = (values: readonly string[]) => ({ type: { summary: values.map((value) => `'${value}'`).join(' | ') } })

const meta = preview.meta({
  args: { children: <CardLink href="#wedstrijden">Alle wedstrijden</CardLink> },
  argTypes: {
    children: { control: false, description: 'Eén of twee `CardLink`s.' },
    tone: {
      control: 'radio',
      description:
        '`game` volgt het spel van de kaart (en is blauw in een kaart die bij geen spel hoort), `blue` is de balk van de site, `red` is voor een link die iets weghaalt.',
      options: cardStripTones,
      table: union(cardStripTones),
    },
  },
  component: CardStrip,
  parameters: {
    docs: {
      description: {
        component: [
          'De balk onderaan een kaart met de link van de kaart erin. Een stap die alleen naar een andere pagina gaat, is een link en geen knop, en de balk geeft die link toch een vaste plek en een duidelijke omgeving.',
          'Alleen de tekst is de link, niet de balk. In een kaart van een spel heeft de balk de kleur van het spel. Een balk buiten een spel is blauw, en rood voor een link die iets weghaalt. Op een zachte kaart heeft de blauwe balk de kleuren van het sterke vlak, zodat hij tegen de kaart afsteekt. Er mogen twee links in één balk; past de tweede niet naast de eerste, dan staat hij eronder.',
          'Beheer gebruikt de balk niet: daar is de link onder aan een kaart een kaartlink (`CardLink`).',
        ].join('\n'),
      },
      page: ControlsDocsPage,
      source: {
        code: `<Card.Strip>\n  <CardLink href="/fans/foarsizzing">Voorspel</CardLink>\n</Card.Strip>`,
        language: 'tsx',
        type: 'code',
      },
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/Card.Strip',
})

const games: { body: string; game: CardGame; label: string; link: string }[] = [
  {
    body: 'sc Heerenveen – Testclub. Kan tot zaterdag 16:45.',
    game: 'prognose',
    label: 'Foarsizzing',
    link: 'Voorspel',
  },
  {
    body: 'Je gaf 15 cijfers. Je hoogste: Testspeler 8½.',
    game: 'uitblinker',
    label: 'Útblinker',
    link: 'Wijzig je cijfers',
  },
  { body: 'Jouw vier: Eerste, Tweede, Derde, Vierde.', game: 'fjouwer', label: 'Fjouwer', link: 'Wijzig je vier' },
  { body: 'De Fankwis van december: tien vragen.', game: 'fantest', label: 'Fankwis', link: 'Doe de Fankwis' },
  { body: 'Je hebt 2 stukjes op de site.', game: 'tribune', label: 'Fan ’e tribune', link: 'Schrijf een stukje' },
]

// A card outside a game, with its title as the heading.
const card = (title: string, children: ReactNode) => (
  <Card aria-labelledby={`strip-${title.replaceAll(/[ ,]+/g, '-')}`}>
    <Heading appearance={3} id={`strip-${title.replaceAll(/[ ,]+/g, '-')}`} level={2}>
      {title}
    </Heading>
    {children}
  </Card>
)

const gameCard = ({ body, game, label, link }: (typeof games)[number], prefix = 'strip') => (
  <Card aria-labelledby={`${prefix}-${game}`} game={game} key={game}>
    <Heading appearance={3} id={`${prefix}-${game}`} level={2}>
      {label}
    </Heading>
    <Text>{body}</Text>
    <Card.Strip>
      <CardLink href="#spel">{link}</CardLink>
    </Card.Strip>
  </Card>
)

const [prognose, uitblinker, fjouwer, fantest, tribune] = games as [
  (typeof games)[number],
  (typeof games)[number],
  (typeof games)[number],
  (typeof games)[number],
  (typeof games)[number],
]

export const Default = meta.story({
  args: { tone: 'blue' },
  name: 'Balk met één link',
  render: ({ children, tone }) =>
    card(
      'Wedstrijden voorbeeld',
      <>
        <Text>
          <Strong>Alle wedstrijden</Strong> van het seizoen, met uitslagen.
        </Text>
        <Card.Strip {...(tone === undefined ? {} : { tone })}>{children}</Card.Strip>
      </>,
    ),
})

export const Foarsizzing = meta.story({ name: 'Foarsizzing (rood)', render: () => gameCard(prognose) })

export const Utblinker = meta.story({ name: 'Útblinker (paars)', render: () => gameCard(uitblinker) })

export const Fjouwer = meta.story({ name: 'Fjouwer (groen)', render: () => gameCard(fjouwer) })

export const Fankwis = meta.story({ name: 'Fankwis (goud)', render: () => gameCard(fantest) })

export const Tribune = meta.story({
  name: 'Fan ’e tribune (blauwgroen), met twee links',
  render: () => (
    <Card aria-labelledby="strip-tribune-twee" game="tribune">
      <Heading appearance={3} id="strip-tribune-twee" level={2}>
        {tribune.label}
      </Heading>
      <Text>{tribune.body}</Text>
      <Card.Strip>
        <CardLink href="#schrijf">Schrijf een stukje</CardLink>
        <CardLink href="#stukjes">Je stukjes</CardLink>
      </Card.Strip>
    </Card>
  ),
})

export const Blue = meta.story({
  name: 'Blauwe balk, met één en met twee links',
  render: () => (
    <>
      {card(
        'Blauw, een link',
        <>
          <Text>Een kaart buiten een spel heeft een blauwe balk.</Text>
          <Card.Strip tone="blue">
            <CardLink href="#terug" icon="arrow-left">
              Nee, terug
            </CardLink>
          </Card.Strip>
        </>,
      )}
      {card(
        'Blauw, twee links',
        <>
          <Text>Twee links staan naast elkaar.</Text>
          <Card.Strip tone="blue">
            <CardLink href="#over-de-wedstrijd">Over de laatste wedstrijd</CardLink>
            <CardLink href="#over-een-speler">Over een speler</CardLink>
          </Card.Strip>
        </>,
      )}
    </>
  ),
})

const softCard = (id: string) => (
  <Card aria-labelledby={id} surface="soft">
    <Heading appearance={3} id={id} level={2}>
      Zacht, blauwe balk
    </Heading>
    <Text>De balk steekt af tegen de zachte kaart.</Text>
    <Card.Strip tone="blue">
      <CardLink href="#wedstrijden">Alle wedstrijden</CardLink>
    </Card.Strip>
  </Card>
)

export const Soft = meta.story({
  name: 'Blauwe balk op een zachte kaart',
  render: () => softCard('strip-zacht'),
})

export const Red = meta.story({
  name: 'Rode balk, met één en met twee links',
  render: () => (
    <>
      {card(
        'Rood, een link',
        <>
          <Text>De rode balk is voor een link die iets weghaalt.</Text>
          <Card.Strip tone="red">
            <CardLink href="#opheffen">Account opheffen</CardLink>
          </Card.Strip>
        </>,
      )}
      {card(
        'Rood, twee links',
        <>
          <Text>Ook de rode balk kan twee links hebben.</Text>
          <Card.Strip tone="red">
            <CardLink href="#opheffen">Account opheffen</CardLink>
            <CardLink href="#gegevens">Mijn gegevens</CardLink>
          </Card.Strip>
        </>,
      )}
    </>
  ),
})

export const Wrapped = meta.story({
  name: 'De tweede link onder de eerste',
  render: () => (
    <div style={{ inlineSize: '17rem' }}>
      <Card aria-labelledby="strip-smal" game="tribune">
        <Heading appearance={3} id="strip-smal" level={2}>
          {tribune.label}
        </Heading>
        <Text>Op een smalle kaart past de tweede link niet naast de eerste.</Text>
        <Card.Strip>
          <CardLink href="#schrijf">Schrijf een stukje</CardLink>
          <CardLink href="#stukjes">Je stukjes</CardLink>
        </Card.Strip>
      </Card>
    </div>
  ),
})

export const EqualHeight = meta.story({
  name: 'Kaarten van ongelijke hoogte',
  render: () => (
    <div style={{ alignItems: 'stretch', display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(2, 1fr)' }}>
      <Card aria-labelledby="strip-hoog" game="fjouwer" style={{ blockSize: '100%' }}>
        <Heading appearance={3} id="strip-hoog" level={2}>
          Een hoge kaart
        </Heading>
        <Text>Er staat meer tekst in. {fjouwer.body}</Text>
        <Text>De balk van de kaart ernaast staat op dezelfde hoogte.</Text>
        <Card.Strip>
          <CardLink href="#spel">{fjouwer.link}</CardLink>
        </Card.Strip>
      </Card>
      <Card aria-labelledby="strip-laag" game="fjouwer" style={{ blockSize: '100%' }}>
        <Heading appearance={3} id="strip-laag" level={2}>
          Een lage kaart
        </Heading>
        <Card.Strip>
          <CardLink href="#spel">{fjouwer.link}</CardLink>
        </Card.Strip>
      </Card>
    </div>
  ),
})

export const Dark = meta.story({
  globals: { theme: 'dark' },
  name: 'Balken in donker',
  render: () => (
    <>
      {games.map((game) => gameCard(game, 'strip-donker'))}
      {card(
        'Blauw in donker',
        <Card.Strip tone="blue">
          <CardLink href="#terug" icon="arrow-left">
            Nee, terug
          </CardLink>
        </Card.Strip>,
      )}
      {softCard('strip-zacht-donker')}
      {card(
        'Rood in donker',
        <Card.Strip tone="red">
          <CardLink href="#opheffen">Account opheffen</CardLink>
        </Card.Strip>,
      )}
    </>
  ),
})

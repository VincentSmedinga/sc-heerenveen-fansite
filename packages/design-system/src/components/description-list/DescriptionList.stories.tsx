import type { ReactNode } from 'react'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { Match } from '../match/Match'
import { PlayerName } from '../player-name/PlayerName'
import { ShortMatch } from '../short-match/ShortMatch'
import { Text } from '../text/Text'
import { DescriptionList } from './DescriptionList'

const inCard = (list: ReactNode) => (
  <Card aria-labelledby="feiten" surface="soft">
    <Heading id="feiten" level={2}>
      Cijfers
    </Heading>
    {list}
  </Card>
)

const player = (givenName: string, surname: string) => <PlayerName givenName={givenName} surname={surname} />

/** The match of a holder with its day after it, outside the link. */
const matchLine = (opponent: string, home: boolean, goalsFor: number, goalsAgainst: number, day: string) => (
  <>
    <ShortMatch goalsAgainst={goalsAgainst} goalsFor={goalsFor} home={home} href="#wedstrijd" opponent={opponent} />
    <span>{day}</span>
  </>
)

const meta = preview.meta({
  component: DescriptionList,
  parameters: {
    docs: {
      description: {
        component: [
          'Een beschrijvingslijst zet korte feiten neer als paren van een term en een omschrijving, zodat een schermlezer hoort wat bij elkaar hoort. Een rij dingen zonder naam is een `List`, en cijfers in kolommen zijn een `DataTable`.',
          'Kies kolommen voor een paar feiten die naast elkaar passen, zoals de competitie en het stadion van een wedstrijd, en de smalle kolommen voor twee korte cijfers die ook op een telefoon naast elkaar moeten staan.',
          'Kies rijen, met de term links en de waarde rechts, voor korte termen met korte waarden zoals cijfers.',
          'Kies onderdelen (onder elkaar) voor een naam boven een waarde, ook als de waarde een zin, een speler of een wedstrijd is. Elk paar is dan een eigen onderdeel van de kaart.',
          'Een term zegt alleen waar het antwoord over gaat: een getal, een datum of een speler staat in de omschrijving. Een paar dat niets te tonen heeft, zoals "Nog geen", krijgt `empty`.',
          'Een record is een `DescriptionList.Record` in een lijst met onderdelen: het cijfer, en direct daaronder wie het heeft.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Tekst/DescriptionList',
})

export const Default = meta.story({
  name: 'Beschrijvingslijst',
  render: (args) => (
    <DescriptionList {...args}>
      <DescriptionList.Item term="Competitie">Eredivisie</DescriptionList.Item>
      <DescriptionList.Item term="Ronde">Speelronde 1</DescriptionList.Item>
      <DescriptionList.Item term="Stadion">Stadion Proeflaan</DescriptionList.Item>
    </DescriptionList>
  ),
})

export const TwoFacts = meta.story({
  name: 'Twee feiten met een langere omschrijving',
  render: () => (
    <DescriptionList>
      <DescriptionList.Item term="Hoogste">plek 2, ronde 6–7 en 10–14</DescriptionList.Item>
      <DescriptionList.Item term="Laagste">plek 11, ronde 20</DescriptionList.Item>
    </DescriptionList>
  ),
})

export const Short = meta.story({
  name: 'Korte paren naast elkaar, ook op een telefoon',
  render: () => (
    <DescriptionList short>
      <DescriptionList.Item term="Voor ons, benut">
        <Text>12</Text>
      </DescriptionList.Item>
      <DescriptionList.Item term="Tegen ons, benut">
        <Text>7</Text>
      </DescriptionList.Item>
    </DescriptionList>
  ),
})

export const Stacked = meta.story({
  name: 'Onderdelen van een kaart',
  render: () =>
    inCard(
      <DescriptionList stacked>
        <DescriptionList.Item term="Eerste doelpunt">
          4 februari 2003, uit bij Stormvogels Telstar (1–3)
        </DescriptionList.Item>
        <DescriptionList.Item term="Vaakst bediend door">Richard Knopper, 3 assists</DescriptionList.Item>
      </DescriptionList>,
    ),
})

export const Aligned = meta.story({
  name: 'Rijen met de naam links en de waarde rechts',
  render: () => (
    <DescriptionList aligned stacked>
      <DescriptionList.Item term="Spelers">28</DescriptionList.Item>
      <DescriptionList.Item term="Gemiddelde leeftijd">24,3 jaar</DescriptionList.Item>
      <DescriptionList.Item term="Landen">11</DescriptionList.Item>
    </DescriptionList>
  ),
})

export const Records = meta.story({
  name: 'Namen boven een waarde in tekstmaat, met een leeg paar',
  render: () => (
    <DescriptionList stacked>
      <DescriptionList.Item empty term="Hattricks">
        <Text>Nog geen</Text>
      </DescriptionList.Item>
      <DescriptionList.Item term="Dubbelslagen">
        <Text>
          <PlayerName givenName="Testspeler" surname="Een" /> 2×, <PlayerName givenName="Testspeler" surname="Twee" />
        </Text>
      </DescriptionList.Item>
      <DescriptionList.Item term="Strafschoppen">
        <Text>1 van de 17 doelpunten</Text>
      </DescriptionList.Item>
    </DescriptionList>
  ),
})

export const WithMatches = meta.story({
  name: 'Met een wedstrijd als omschrijving',
  render: () => (
    <DescriptionList stacked>
      <DescriptionList.Item term="Grootste zege">
        <Match
          dateTime="2026-10-25"
          detailsBelow
          goalsAgainst={0}
          goalsFor={6}
          home
          opponent="Voorbeeld United"
          round="Speelronde 2"
          status="played"
          time="25 okt 2026"
        />
      </DescriptionList.Item>
      <DescriptionList.Item term="Vroegste doelpunt">
        <Match
          dateTime="2026-11-01"
          detailsBelow
          extra="minuut 3 · Testspeler"
          goalsAgainst={1}
          goalsFor={2}
          home={false}
          opponent="Testclub"
          round="Speelronde 3"
          status="played"
          time="1 nov 2026"
        />
      </DescriptionList.Item>
      <DescriptionList.Item term="Langste reeks zonder nederlaag">
        <p>12 wedstrijden, 2015/16</p>
      </DescriptionList.Item>
    </DescriptionList>
  ),
})

export const RecordOneHolder = meta.story({
  name: 'Een record met één houder',
  render: () =>
    inCard(
      <DescriptionList stacked>
        <DescriptionList.Record
          figure="5"
          holders={[
            {
              detail: matchLine('Voorbeeld United', false, 5, 0, '10 dec 2011'),
              key: 'a',
              name: player('Test', 'Speler'),
            },
          ]}
          term="Meeste doelpunten in één wedstrijd"
          word="doelpunten"
        />
      </DescriptionList>,
    ),
})

export const RecordMoreHolders = meta.story({
  name: 'Een record met meer houders',
  render: () =>
    inCard(
      <DescriptionList stacked>
        <DescriptionList.Record
          figure="1’"
          figureSpoken="minuut 1"
          holders={[
            { detail: matchLine('Testclub', false, 3, 1, '19 mrt 1993'), key: 'a', name: player('Snelle', 'Speler') },
            {
              detail: matchLine('Proefstad United', true, 6, 0, '25 mei 2003'),
              key: 'b',
              name: player('Proef', 'van der Veld'),
            },
          ]}
          term="Snelste doelpunt"
        />
      </DescriptionList>,
    ),
})

export const RecordSeason = meta.story({
  name: 'Een record van een seizoen',
  render: () =>
    inCard(
      <DescriptionList stacked>
        <DescriptionList.Record
          figure="31"
          holders={[{ detail: <Link href="#seizoen">seizoen 1999/00</Link>, key: 'a', name: player('Test', 'Speler') }]}
          term="Meeste doelpunten in één seizoen"
          word="doelpunten"
        />
      </DescriptionList>,
    ),
})

export const RecordCareer = meta.story({
  name: 'Een record van een loopbaan',
  render: () =>
    inCard(
      <DescriptionList stacked>
        <DescriptionList.Record
          figure="306"
          holders={[{ detail: '1996–2009', key: 'a', name: <Link href="#speler">{player('Test', 'Keeper')}</Link> }]}
          term="Meeste wedstrijden"
          word="wedstrijden"
        />
      </DescriptionList>,
    ),
})

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { PitchPlayer } from './PitchPlayer'

const meta = preview.meta({
  argTypes: {
    captain: { description: 'Of de speler de aanvoerder is: een "A" linksonder en het woord in de zin.' },
    card: { description: 'De zwaarste kaart die hij kreeg, met de minuut.' },
    extraTime: { description: 'Of de wedstrijd in verlenging ging. De ring loopt dan tot 120 minuten.' },
    goals: {
      description:
        'Zijn doelpunten. Vanaf twee staat het aantal bij de bal. Eigen doelpunten hebben een rode bal en een eigen merk.',
    },
    lead: { description: 'Wat vóór de naam onder het vlak staat bij een naamgenoot: een beginletter of de voornaam.' },
    minutesFrom: {
      description:
        'De minuut vanaf waar zijn minuten tellen; na een wissel in de rust is dat 45. Een basisspeler laat het weg.',
    },
    minutesPlayed: { description: 'De minuten die hij speelde. De ring toont ze als een boog.' },
    name: { description: 'De naam. De achternaam staat onder de speler.' },
    ours: { description: 'Of hij voor sc Heerenveen speelt: het vlak is gevuld, bij de tegenstander open.' },
    shirtNumber: { description: 'Het rugnummer, in het vlak. Een speler zonder rugnummer laat het vlak leeg (null).' },
    shortName: {
      description:
        'Wat onder het vlak staat in plaats van de achternaam, zoals bij een tegenstander. De zin voor een schermlezer houdt de hele naam.',
    },
    substitutedOffAt: { description: 'De minuut waarop hij eruit ging. Een speler die bleef staan laat het weg.' },
    uitblinker: {
      description: 'Of de fans hem de uitblinker vonden. Zijn teken staat dan achter de naam, nooit op de schijf.',
    },
  },
  component: PitchPlayer,
  decorators: [
    (Story) => (
      <ol
        style={{
          background: 'var(--hf-colour-background-pitch)',
          borderRadius: '0.5rem',
          display: 'grid',
          inlineSize: '8rem',
          listStyle: 'none',
          margin: 0,
          padding: '1.5rem 1rem 1rem',
        }}
      >
        <Story />
      </ol>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'Eén speler op het veld: een rond vlak met het rugnummer, een ring met de minuten die hij speelde, merken voor zijn doelpunten (vanaf twee met het aantal), een kaart, een wissel en de aanvoerder, en de achternaam eronder.',
          'Het veld (`MatchPitch`) zet de spelers op hun plek. Een schermlezer hoort één zin per speler en slaat de tekening over.',
          'Heeft zijn naam een `href`, dan is de speler één link met die zin als naam. Alleen de achternaam is onderstreept, en de streep is dikker onder de muis en met de focus.',
          'Hij is gebouwd uit `PlayerDisc`, `MatchIcon` en `PlayerName`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/PitchPlayer',
})

export const Default = meta.story({
  args: {
    captain: true,
    card: { kind: 'yellow-card', minute: 27 },
    extraTime: false,
    goals: [{ minute: 12 }],
    minutesPlayed: 62,
    name: { givenName: 'Rick', surname: 'Demo' },
    ours: true,
    shirtNumber: 9,
    substitutedOffAt: 62,
  },
  name: 'Een speler met alle merken',
})

export const SharedSurname = meta.story({
  args: {
    lead: 'R.',
    minutesPlayed: 90,
    name: { givenName: 'Rick', surname: 'Demo' },
    ours: true,
    shirtNumber: 6,
  },
  name: 'Met beginletter: een ander met dezelfde achternaam speelde in die jaren',
})

export const Opponent = meta.story({
  args: {
    minutesPlayed: 90,
    name: { givenName: 'Hein van Testma', surname: '' },
    ours: false,
    shirtNumber: 1,
    shortName: 'Van Testma',
  },
  name: 'Een speler van de tegenstander',
})

export const CameOn = meta.story({
  args: {
    minutesFrom: 62,
    minutesPlayed: 28,
    name: { givenName: 'Gerrit', surname: 'Nepper' },
    ours: true,
    shirtNumber: 14,
  },
  name: 'Ingevallen: de ring begint bij zijn minuut',
})

export const SentOff = meta.story({
  args: {
    card: { kind: 'red-card', minute: 45 },
    minutesPlayed: 45,
    name: { givenName: 'Wim', surname: 'Dummy' },
    ours: true,
    shirtNumber: 4,
  },
  name: 'Rode kaart: de ring stopt',
})

export const MinutesUnknown = meta.story({
  args: {
    card: { kind: 'red-card', minute: null },
    minutesPlayed: null,
    name: { givenName: 'Wim', surname: 'Dummy' },
    ours: true,
    shirtNumber: 4,
  },
  name: 'Minuten onbekend: geen ring',
})

export const OwnGoal = meta.story({
  args: {
    goals: [{ minute: 77, ownGoal: true }],
    minutesPlayed: 90,
    name: { givenName: 'Teun', surname: 'Consectetur' },
    ours: false,
    shirtNumber: 10,
  },
  name: 'Eigen doelpunt',
})

export const TwoGoals = meta.story({
  args: {
    goals: [{ minute: 18 }, { minute: 29 }],
    minutesPlayed: 90,
    name: { givenName: 'Bram', surname: 'Visser' },
    ours: true,
    shirtNumber: 7,
  },
  name: 'Twee doelpunten',
})

export const ThreeGoals = meta.story({
  args: {
    goals: [{ minute: 18 }, { minute: 29 }, { minute: 34 }],
    minutesPlayed: 90,
    name: { givenName: 'Okke', surname: 'Sjabloon' },
    ours: true,
    shirtNumber: 9,
  },
  name: 'Drie doelpunten',
})

export const FiveGoals = meta.story({
  args: {
    goals: [{ minute: 18 }, { minute: 29 }, { minute: 34 }, { minute: 51 }, { minute: 66 }],
    minutesPlayed: 90,
    name: { givenName: 'Jelle', surname: 'Voorbeeld' },
    ours: true,
    shirtNumber: 10,
  },
  name: 'Vijf doelpunten',
})

export const SevenGoals = meta.story({
  args: {
    goals: [
      { minute: 18 },
      { minute: 29 },
      { minute: 34 },
      { minute: 51 },
      { minute: 66 },
      { minute: 78 },
      { minute: 88 },
    ],
    minutesPlayed: 90,
    name: { givenName: 'Sander', surname: 'Proef' },
    ours: true,
    shirtNumber: 11,
  },
  name: 'Zeven doelpunten',
})

export const BothKinds = meta.story({
  args: {
    card: { kind: 'yellow-card', minute: 27 },
    goals: [
      { minute: 18 },
      { minute: 29 },
      { minute: 34 },
      { minute: 51, ownGoal: true },
      { minute: null, ownGoal: true },
    ],
    minutesPlayed: 90,
    name: { givenName: 'Teun', surname: 'Consectetur' },
    ours: true,
    shirtNumber: 5,
  },
  name: 'Doelpunten en eigen doelpunten: twee merken boven het vlak',
})

export const WithoutShirtNumber = meta.story({
  args: {
    captain: true,
    minutesPlayed: 90,
    name: { givenName: 'Sieb', surname: 'Zonderman' },
    ours: true,
    shirtNumber: null,
  },
  name: 'Zonder rugnummer: het vlak blijft leeg',
})

export const Uitblinker = meta.story({
  args: {
    minutesPlayed: 90,
    name: { givenName: 'Sjoerd', surname: 'Voorbeeld' },
    ours: true,
    shirtNumber: 10,
    uitblinker: true,
  },
  name: 'De uitblinker: het teken achter zijn naam',
})

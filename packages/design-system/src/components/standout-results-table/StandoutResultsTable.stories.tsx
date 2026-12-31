import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { StandoutResultsTable, type StandoutResultsTableRow } from './StandoutResultsTable'

// A made-up season of twelve clubs, sc Heerenveen sixth. Two results stand out by the rule of
// the site: a win at home against the leader and a loss away at the last club but one.
const finished: StandoutResultsTableRow[] = [
  {
    away: { awayGoals: 1, homeGoals: 3 },
    club: 'Proefstad SV',
    home: { awayGoals: 0, homeGoals: 2, standout: true },
    position: 1,
  },
  { away: { awayGoals: 2, homeGoals: 2 }, club: 'Demo Boys', home: { awayGoals: 2, homeGoals: 1 }, position: 2 },
  { away: { awayGoals: 0, homeGoals: 1 }, club: 'Voorbeeld United', home: { awayGoals: 0, homeGoals: 0 }, position: 3 },
  { away: { awayGoals: 1, homeGoals: 1 }, club: 'Testdorp FC', home: { awayGoals: 3, homeGoals: 1 }, position: 4 },
  { away: { awayGoals: 2, homeGoals: 0 }, club: 'Voorbeeld City', home: { awayGoals: 1, homeGoals: 2 }, position: 5 },
  { club: 'sc Heerenveen', own: true, position: 6 },
  { away: { awayGoals: 2, homeGoals: 1 }, club: 'Nepstad Rangers', home: { awayGoals: 1, homeGoals: 1 }, position: 7 },
  {
    away: { awayGoals: 3, homeGoals: 0 },
    club: 'Excelsior Oefenstad',
    home: { awayGoals: 0, homeGoals: 4 },
    position: 8,
  },
  { away: { awayGoals: 1, homeGoals: 2 }, club: 'Oefenveld AFC', home: { awayGoals: 1, homeGoals: 2 }, position: 9 },
  { away: { awayGoals: 2, homeGoals: 2 }, club: 'Proef Boys', home: { awayGoals: 0, homeGoals: 3 }, position: 10 },
  {
    away: { awayGoals: 0, homeGoals: 2, standout: true },
    club: 'FC Testveen',
    home: { awayGoals: 1, homeGoals: 5 },
    position: 11,
  },
  { away: { awayGoals: 1, homeGoals: 1 }, club: 'SV Nepdorp', home: { awayGoals: 1, homeGoals: 1 }, position: 12 },
]

// The same clubs halfway a running season, in the standing of now: most of the second meetings
// are still to play, and one match will never be played. A loss at home against the last club
// stands out.
const running: StandoutResultsTableRow[] = [
  { away: 'to-play', club: 'Demo Boys', home: { awayGoals: 3, homeGoals: 1 }, position: 1 },
  { away: { awayGoals: 2, homeGoals: 1 }, club: 'Testdorp FC', home: 'to-play', position: 2 },
  { club: 'sc Heerenveen', own: true, position: 3 },
  { away: 'to-play', club: 'Proefstad SV', home: { awayGoals: 2, homeGoals: 2 }, position: 4 },
  { away: { awayGoals: 0, homeGoals: 0 }, club: 'Voorbeeld United', home: 'to-play', position: 4 },
  { away: 'not-played', club: 'Excelsior Oefenstad', home: { awayGoals: 1, homeGoals: 2 }, position: 6 },
  { away: { awayGoals: 1, homeGoals: 0 }, club: 'Nepstad Rangers', home: 'to-play', position: 7 },
  { away: 'to-play', club: 'Oefenveld AFC', home: { awayGoals: 1, homeGoals: 1 }, position: 8 },
  { away: 'to-play', club: 'Proef Boys', home: 'to-play', position: 9 },
  {
    away: 'to-play',
    club: 'FC Testveen',
    home: { awayGoals: 2, homeGoals: 1, standout: true },
    position: 10,
  },
]

const meta = preview.meta({
  args: { caption: 'Onze uitslagen tegen elke club in de Eredivisie 2025/26', rows: finished },
  argTypes: {
    caption: {
      control: 'text',
      description: 'Het bijschrift met de competitie en het seizoen, alleen voor een schermlezer.',
    },
    rows: {
      description:
        'Alle clubs van de stand op volgorde, onze eigen rij met `own`. Per club de uitslag thuis en uit, `to-play` of `not-played`, en `standout` voor een opvallende uitslag.',
    },
    standoutName: {
      control: 'text',
      description: 'De woorden in de legenda achter het uitroepteken. Standaard "opvallende uitslag".',
    },
  },
  component: StandoutResultsTable,
  parameters: {
    docs: {
      description: {
        component: [
          'Onze uitslag thuis en uit tegen elke andere club van de competitie, op volgorde van de stand, met onze eigen rij op onze plek zoals in de stand.',
          'Elke uitslag staat in een blokje met de lichte kleur van winst, gelijk of verlies, zodat je ziet of we de clubs onder ons versloegen en van de clubs boven ons verloren.',
          'Een opvallende uitslag krijgt een ring en een rondje met een uitroepteken; welke uitslag opvallend is, beslist de pagina.',
          'Kies hem onder de stand van een seizoen waarin elke club zijn twee wedstrijden tegen ons heeft.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  render: (args) => (
    <div style={{ maxInlineSize: '30rem' }}>
      <Card aria-labelledby="opvallend-kop">
        <Heading id="opvallend-kop" level={2}>
          Opvallende uitslagen
        </Heading>
        <StandoutResultsTable {...args} />
      </Card>
    </div>
  ),
  tags: ['autodocs'],
  title: 'Patronen/StandoutResultsTable',
})

export const Finished = meta.story({
  name: 'Afgelopen seizoen, met opvallende uitslagen',
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const row = canvasElement.querySelector('tbody tr')

    // On a card of normal width the four columns stand side by side.
    await expect(row === null ? '' : getComputedStyle(row).display).toBe('table-row')
  },
})

export const Running = meta.story({
  args: {
    caption: 'Onze uitslagen tegen elke club in de Eredivisie 2026/27, op volgorde van de stand van nu',
    rows: running,
  },
  name: 'Lopend seizoen, met wedstrijden die nog komen',
})

export const Narrow = meta.story({
  name: 'Op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals op een telefoon van 320 pixels: elke rij loopt over twee regels, met de plek en de club boven en de uitslagen eronder.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const block = canvasElement.querySelector('.hf-standout-results')!

    for (const row of canvasElement.querySelectorAll('tbody tr:not(.hf-standout-results-own)')) {
      const club = row.querySelector('.hf-standout-results-club')!
      const home = row.querySelector('.hf-standout-results-home')!

      // Narrower than 17em, a row is a grid, and its results stand on a line under the club.
      await expect(getComputedStyle(row).display).toBe('grid')
      await expect(home.getBoundingClientRect().top).toBeGreaterThanOrEqual(club.getBoundingClientRect().bottom - 1)
    }

    // Nothing runs out of the card.
    await expect(block.scrollWidth).toBeLessThanOrEqual(Math.ceil(block.getBoundingClientRect().width))
  },
  // About as wide as a card on a phone of 320px.
  render: (args) => (
    <div style={{ inlineSize: '18rem' }}>
      <Card aria-labelledby="opvallend-smal-kop">
        <Heading id="opvallend-smal-kop" level={2}>
          Opvallende uitslagen
        </Heading>
        <StandoutResultsTable {...args} />
      </Card>
    </div>
  ),
})

export const LargeText = meta.story({
  name: 'Met grote letters op een telefoon',
  parameters: {
    docs: {
      description: {
        story:
          'In een blok dat heel smal is voor zijn letters staat de plek boven de clubnaam, en heeft de naam de hele breedte. Een woord van een clubnaam breekt nooit: past een rij dan niet, dan schuift de tabel in haar eigen vlak.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready

    const block = canvasElement.querySelector<HTMLElement>('.hf-standout-results')!

    // Where the two results start, in each row that has them: the place under the icon says
    // whether a match was at home or away, so they are the same in every row.
    for (const column of ['home', 'away']) {
      const starts = [
        ...canvasElement.querySelectorAll(`tr:not(.hf-standout-results-own) .hf-standout-results-${column}`),
      ]
      const lefts = new Set(starts.map((cell) => Math.round(cell.getBoundingClientRect().left)))

      await expect(lefts.size).toBe(1)
    }

    for (const row of canvasElement.querySelectorAll('tbody tr')) {
      const place = row.querySelector('.hf-standout-results-place')!
      const club = row.querySelector<HTMLElement>('.hf-standout-results-club')!

      await expect(place.getBoundingClientRect().bottom).toBeLessThanOrEqual(club.getBoundingClientRect().top + 1)
      // No word is wider than the cell, so none breaks in the middle.
      await expect(club.scrollWidth).toBeLessThanOrEqual(club.clientWidth)
      await expect(getComputedStyle(club).overflowWrap).toBe('normal')
      // Nothing falls off at the start, where no scrolling reaches it.
      await expect(place.getBoundingClientRect().left).toBeGreaterThanOrEqual(block.getBoundingClientRect().left - 1)
    }
  },
  // As wide as a card on a phone of 320px leaves it with letters of twice the size.
  render: (args) => (
    <div style={{ inlineSize: '12rem' }}>
      <Card aria-labelledby="opvallend-groot-kop">
        <Heading id="opvallend-groot-kop" level={2}>
          Opvallende uitslagen
        </Heading>
        <StandoutResultsTable {...args} />
      </Card>
    </div>
  ),
})

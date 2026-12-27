import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { Text } from '../text/Text'
import { BarList } from './BarList'

const meta = preview.meta({
  argTypes: {
    rows: { description: 'De regels van boven naar onder: de naam, bijvoorbeeld een link, en het getal.' },
    whole: { description: 'Het getal waarbij een balk vol is, zoals 100 bij procenten.' },
  },
  component: BarList,
  parameters: {
    docs: {
      description: {
        component: [
          'Een lijst met liggende balken, één regel per naam, zoals de doelpunten van een speler per seizoen.',
          'Is de lijst een ranglijst van spelers, geef dan `ranking` mee: balken staan er dan alleen als de getallen echt verschillen, of altijd als je met `whole` zegt wat een volle balk is (zie de pagina Gegevens tonen).',
          'De naam en het getal zijn de tekst van de lijst; de balk is versiering die een schermlezer overslaat. Zet de lijst in een `Card` onder een kop van niveau 2 die zegt wat de balken tellen.',
          'Staat er een eenheid achter het getal, zoals een procent, geef die dan mee met `unit`; de balken blijven even lang als de getallen.',
          'Is een getal een deel van iets, zoals de doelpunten in een aantal wedstrijden, geef dat aantal dan mee met `total`, met de zin die een schermlezer in plaats van beide leest, en leg onder de lijst uit wat de twee getallen zijn.',
          'Het spoor van zo’n regel is dan zo lang als haar aantal, zodat je de delen kunt vergelijken. Een regel zonder `total` heeft in zo’n lijst geen spoor.',
          'Is het geheel een seizoen met wedstrijden waarvan we de opstelling niet kennen, of die nog komen, geef die aantallen dan mee met `noLineUp` en `toPlay`: het spoor toont ze als een donkerder grijs deel en als een rand. Noem die aantallen ook in tekst onder de grafiek. `BarList.Legend` noemt ze.',
          'Zijn alle getallen een deel van hetzelfde, zoals procenten van de fans, geef dat geheel dan mee met `whole`.',
          'Kennen we een getal niet, geef de regel dan `missing` met een woord, zoals `niet bekend`: ze toont een streepje en geen balk, en een schermlezer leest het woord. Een onbekend getal is nooit nul.',
          'De balken zijn dik, groen en staan op een spoor: groen is hier een aantal, dezelfde kleur als in een tabel en een staafdiagram.',
          'Moet één regel opvallen, markeer die dan met `highlight`, en zeg ook in de naam waarom.',
          'Heeft de lijst weinig ruimte, zoals met grote tekst op een telefoon, dan staat de balk onder de naam en het getal.',
          'Hij is gebouwd uit `Bar`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/BarList',
})

export const Default = meta.story({
  args: {
    rows: [
      { label: <Link href="#">2002/03</Link>, value: 5 },
      { label: <Link href="#">2003/04</Link>, value: 19 },
      { label: <Link href="#">2007/08</Link>, value: 6 },
      { label: <Link href="#">2008/09</Link>, value: 0 },
    ],
  },
  name: 'Doelpunten per seizoen',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="balken-een">
        <Heading id="balken-een" level={2}>
          Doelpunten per seizoen
        </Heading>
        <BarList {...args} />
      </Card>
    </div>
  ),
})

export const OnSoftCard = meta.story({
  args: {
    rows: [
      { label: <Link href="#">2002/03</Link>, value: 5 },
      { label: <Link href="#">2003/04</Link>, value: 19 },
      { label: <Link href="#">2007/08</Link>, value: 6 },
    ],
  },
  name: 'Op een zacht vlak, in de zijkolom',
  render: (args) => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="balken-zacht" surface="soft">
        <Heading id="balken-zacht" level={2}>
          Doelpunten per seizoen
        </Heading>
        <BarList {...args} />
      </Card>
    </div>
  ),
})

export const Percentages = meta.story({
  args: {
    rows: [
      { label: 'Vente', value: 71 },
      { label: 'Noppert', value: 44 },
      { label: 'Proper', value: 39 },
    ],
    unit: '%',
    whole: 100,
    wide: true,
  },
  name: 'Met een eenheid achter het getal',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="balken-procent">
        <Heading id="balken-procent" level={2}>
          Het vaakst gekozen
        </Heading>
        <BarList {...args} />
      </Card>
    </div>
  ),
})

export const MarkedRow = meta.story({
  args: {
    rows: [
      {
        highlight: true,
        label: (
          <>
            <strong>2–1</strong> (uitslag)
          </>
        ),
        value: 14,
      },
      { label: '1–0', value: 11 },
      { label: '1–1', value: 8 },
      { label: 'anders', value: 15 },
    ],
  },
  name: 'Met een gemarkeerde regel',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="balken-gemarkeerd">
        <Heading id="balken-gemarkeerd" level={2}>
          Meest voorspelde eindstanden
        </Heading>
        <BarList {...args} />
      </Card>
    </div>
  ),
})

export const LittleRoom = meta.story({
  args: {
    rows: [
      {
        highlight: true,
        label: (
          <>
            <Link href="#">Verenigd Koninkrijk</Link> (meeste minuten)
          </>
        ),
        value: 1170,
      },
      { label: 'Nederland', value: 640 },
      { label: 'Denemarken', value: 90 },
    ],
    unit: ' min',
    wide: true,
  },
  name: 'Met weinig ruimte',
  render: (args) => (
    <div style={{ maxInlineSize: '13rem' }}>
      <Card aria-labelledby="balken-smal">
        <Heading id="balken-smal" level={2}>
          Minuten per land
        </Heading>
        <BarList {...args} />
      </Card>
    </div>
  ),
})

export const WithTotals = meta.story({
  args: {
    rows: [
      {
        label: <Link href="#">2022/23</Link>,
        total: { count: 27, spoken: '7 doelpunten in 27 wedstrijden' },
        value: 7,
      },
      {
        label: <Link href="#">2023/24</Link>,
        total: { count: 38, spoken: '16 doelpunten in 38 wedstrijden' },
        value: 16,
      },
      {
        label: <Link href="#">2024/25</Link>,
        total: { count: 19, spoken: '9 doelpunten in 19 wedstrijden' },
        value: 9,
      },
      { label: <Link href="#">2025/26</Link>, total: { count: 1, spoken: '0 doelpunten in 1 wedstrijd' }, value: 0 },
      { label: <Link href="#">2026/27</Link>, value: 3 },
    ],
  },
  name: 'Met het aantal erachter',
  play: async ({ canvasElement }) => {
    const widths = [...canvasElement.querySelectorAll('.hf-bar-list-whole')].map(
      (track) => track.getBoundingClientRect().width,
    )
    // The season with the most matches fills the column; a single match stays visible.
    await expect(widths[1]).toBeGreaterThan(widths[0]!)
    await expect(widths[3]).toBeGreaterThanOrEqual(4)
  },
  render: (args) => (
    <Card aria-labelledby="balken-totaal">
      <Heading id="balken-totaal" level={2}>
        Doelpunten per seizoen
      </Heading>
      <BarList {...args} />
      <Text appearance="meta">Doelpunten / gespeelde wedstrijden</Text>
    </Card>
  ),
})

export const Seasons = meta.story({
  args: {
    rows: [
      {
        label: <Link href="#">1993/94</Link>,
        total: { count: 36, noLineUp: 8, spoken: '3 wedstrijden gespeeld van 36, van 8 geen opstelling', toPlay: 0 },
        value: 3,
      },
      {
        label: <Link href="#">1994/95</Link>,
        total: { count: 40, noLineUp: 0, spoken: '20 wedstrijden gespeeld van 40', toPlay: 0 },
        value: 20,
      },
      {
        label: <Link href="#">1995/96</Link>,
        total: { count: 19, noLineUp: 0, spoken: '19 wedstrijden gespeeld van 19, nog 18 te spelen', toPlay: 18 },
        value: 19,
      },
      {
        label: <Link href="#">1996/97</Link>,
        total: {
          count: 20,
          noLineUp: 11,
          spoken: '9 wedstrijden gespeeld van 20, van 11 geen opstelling, nog 1 te spelen',
          toPlay: 1,
        },
        value: 9,
      },
    ],
  },
  name: 'Met wedstrijden zonder opstelling en nog te spelen',
  play: async ({ canvasElement }) => {
    const width = (selector: string) => canvasElement.querySelector(selector)!.getBoundingClientRect().width
    // A part shows at least 4px, besides the corner it lies under the part before it.
    await expect(width('.hf-bar-list-segments > .hf-bar-list-unknown')).toBeGreaterThanOrEqual(7)
    await expect(width('.hf-bar-list-segments > .hf-bar-list-to-play')).toBeGreaterThanOrEqual(7)
  },
  render: (args) => (
    <Card aria-labelledby="balken-seizoenen" surface="soft">
      <Heading id="balken-seizoenen" level={2}>
        Wedstrijden per seizoen
      </Heading>
      <BarList {...args} />
      <BarList.Legend
        parts={[
          { label: 'Geen opstelling', part: 'no-line-up' },
          { label: 'Nog te spelen', part: 'to-play' },
        ]}
      />
      <Text appearance="meta">Wedstrijden / gespeelde wedstrijden</Text>
      <Text appearance="meta">
        Geen opstelling: 8 in 1993/94 en 11 in 1996/97. Nog te spelen: 18 in 1995/96 en 1 in 1996/97.
      </Text>
    </Card>
  ),
})

export const WithUnknown = meta.story({
  args: {
    rows: [
      {
        label: <Link href="#">2001/02</Link>,
        total: { count: 30, spoken: '9 keer de nul in 30 wedstrijden' },
        value: 9,
      },
      { label: <Link href="#">2002/03</Link>, missing: 'niet bekend' },
      { label: <Link href="#">2003/04</Link>, value: 0 },
    ],
  },
  name: 'Met een onbekend getal',
  render: (args) => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="balken-onbekend" surface="soft">
        <Heading id="balken-onbekend" level={2}>
          De nul per seizoen
        </Heading>
        <BarList {...args} />
        <Text appearance="meta">De nul / gespeelde wedstrijden</Text>
      </Card>
    </div>
  ),
})

export const RankingWithoutBars = meta.story({
  args: {
    ranking: true,
    rows: [
      { label: 'Wouter Proefman', value: 16 },
      { label: 'Gerrit Nepper', value: 15 },
      { label: 'Rick Demo', value: 14 },
    ],
    wide: true,
  },
  name: 'Een ranglijst met getallen dicht bij elkaar, zonder balken',
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.hf-bar-list-track')).toBeNull()
  },
  render: (args) => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="balken-ranglijst" surface="soft">
        <Heading id="balken-ranglijst" level={2}>
          Doelpuntenmakers
        </Heading>
        <BarList {...args} />
      </Card>
    </div>
  ),
})

export const RankingWithFixedWhole = meta.story({
  args: {
    ranking: true,
    rows: [
      { label: 'Wouter Proefman', text: '100%', value: 1800 },
      { label: 'Gerrit Nepper', text: '98%', value: 1764 },
      { label: 'Rick Demo', text: '87,5%', value: 1575 },
    ],
    whole: 1800,
    wide: true,
  },
  name: 'Een ranglijst met een vast geheel, altijd met balken',
  play: async ({ canvasElement }) => {
    const width = (selector: string, at: number) =>
      canvasElement.querySelectorAll(selector)[at]!.getBoundingClientRect().width
    await expect(width('.hf-bar-list-fill', 2) / width('.hf-bar-list-track', 2)).toBeCloseTo(0.875, 2)
  },
  render: (args) => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="balken-geheel" surface="soft">
        <Heading id="balken-geheel" level={2}>
          Minuten
        </Heading>
        <BarList {...args} />
        <Text appearance="meta">Van de 1.800 minuten.</Text>
      </Card>
    </div>
  ),
})

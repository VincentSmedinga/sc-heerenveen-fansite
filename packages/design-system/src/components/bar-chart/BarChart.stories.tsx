import type { CSSProperties } from 'react'

import { userEvent } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { formatNumber } from '../../number'
import { Card } from '../card/Card'
import { type ChartTone } from '../chart/tones'
import { movingAverage } from '../chart/trend'
import { DataTable } from '../data-table/DataTable'
import { Heading } from '../heading/Heading'
import { Strong } from '../strong/Strong'
import { Text } from '../text/Text'
import { BarChart, type BarChartBar, type BarChartPair } from './BarChart'

const meta = preview.meta({
  argTypes: {
    axis: {
      description:
        'De nummers onder de plekken, elk met een streepje erboven, en het bijschrift, of `false` voor niets. Een eigen nummer met `optional` valt weg waar de grafiek te smal is voor alle: eerst om de ander, het eerste blijft altijd.',
    },
    bars: {
      description:
        'De staafjes, één per plek: een staafje of een paar van twee naast elkaar, op dezelfde schaal. `null` is een plek zonder staafje.',
    },
    children: { description: 'Lagen op dezelfde grafiek, zoals een `BarChart.Trend`.' },
    dividers: {
      description:
        'Gestreepte verticale lijnen waar iets verandert, zoals een nieuwe trainer: 12 is de lijn tussen de twaalfde en de dertiende plek.',
    },
    max: { description: 'De waarde van een vol staafje. Ook de schaal van de lijn.' },
    ticks: {
      description:
        'Hulplijnen op deze waarden, en op een brede grafiek de getallen aan de zijkant. In een grafiek van de gewone hoogte passen er drie onder elkaar.',
    },
    tickText: { description: 'De tekst van een cijfer aan de zijkant, bijvoorbeeld met een punt bij duizendtallen.' },
    zero: {
      control: 'radio',
      description: 'Een waarde 0: `stub` is een streepje op de grond, `none` toont niets.',
      options: ['stub', 'none'],
      table: { type: { summary: "'stub' | 'none'" } },
    },
  },
  component: BarChart,
  parameters: {
    docs: {
      description: {
        component: [
          'Een staafdiagram zet een reeks waarden naast elkaar: een staafje per plek, van links naar rechts, zo hoog als de waarde bij de schaal past.',
          'Een staafje dat alleen telt is groen, zoals de balken van een tabel en een lijst; groen is dan een aantal, en rood en grijs zijn alleen een uitslag.',
          'Een plek zonder staafje toont alleen de grond, zodat de grafiek laat zien hoe lang de reeks wordt.',
          'Een plek kan ook twee staafjes naast elkaar hebben, zoals de doelpunten voor en tegen: ze delen de schaal, dus je ziet per plek welke hoger is.',
          'Een `BarChart.Swatch` is de sleutel in de kleur van een staafje, voor de legenda en de kopjes van de tabel, en `BarChart.WithTable` zet de grafiek en zijn tabel naast elkaar waar de kaart ruimte heeft.',
          'Het onderdeel weet niets over wat de staafjes meten: de tonen, de schaal en de nummers zijn van de pagina.',
          'Een `BarChart.Trend` tekent er een vloeiende lijn overheen, op dezelfde schaal.',
          'Met `labels` op de lijn volgt een tooltip de aanwijzer en toont de tekst van het dichtstbijzijnde punt; een tik of sleep met de vinger doet hetzelfde.',
          'De grafiek is een plaatje van getallen en daarom verborgen voor een schermlezer: zet dezelfde getallen als tekst of in een `DataTable` ernaast.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/BarChart',
})

/** Made-up goals per match of twelve matches, and how each ended. */
const goals = [2, 0, 3, 1, 1, 4, 2, 0, 2, 3, 1, 2]
const endings: ChartTone[] = [
  'positive',
  'negative',
  'positive',
  'neutral',
  'neutral',
  'positive',
  'positive',
  'negative',
  'neutral',
  'positive',
  'negative',
  'positive',
]

const bars: (BarChartBar | null)[] = [
  ...goals.map((value, index) => ({ tone: endings[index]!, value })),
  ...Array.from({ length: 22 }, () => null),
]

const latest = formatNumber(movingAverage(goals, 5).at(-1) ?? 0, 1)

/** The average per match over five matches, from the fifth match on, as the tooltip says it. */
const averages = movingAverage([...goals, ...Array.from({ length: 22 }, () => null)], 5)
const averageLabels = averages.map((value) => (value === null ? null : formatNumber(value, 1)))

const GoalsCard = ({ trend = true }: { trend?: boolean }) => (
  <div style={{ maxInlineSize: '36rem' }}>
    <Card aria-labelledby="doelpunten-kop">
      <Heading id="doelpunten-kop" level={2}>
        Doelpunten per wedstrijd
      </Heading>
      <BarChart axis={{ title: 'Speelronde' }} bars={bars} max={4} ticks={[0, 2, 4]}>
        {trend && <BarChart.Trend labels={averageLabels} values={averages} />}
      </BarChart>
      <Text appearance="meta">
        {`De lijn laat zien hoeveel doelpunten sc Heerenveen per wedstrijd maakte in de laatste 5 wedstrijden: nu ${latest}.`}
      </Text>
      <div
        style={{
          columnGap: '1.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(14rem, 100%), 1fr))',
          rowGap: '1.5rem',
        }}
      >
        {[goals.slice(0, 6), goals.slice(6)].map((half, part) => (
          <DataTable
            caption={`Doelpunten van sc Heerenveen per speelronde, ronde ${part * 6 + 1} tot en met ${part * 6 + half.length}`}
            columns={['Speelronde', 'Doelpunten']}
            key={part}
            rows={half.map((value, index) => ({ cells: [value], header: String(part * 6 + index + 1) }))}
          />
        ))}
      </div>
    </Card>
  </div>
)

export const Default = meta.story({
  args: { axis: { title: 'Speelronde' }, bars, max: 4, ticks: [0, 2, 4] },
  name: 'Staafjes met hulplijnen, met besturing',
  render: (args) => (
    <div style={{ maxInlineSize: '36rem' }}>
      <BarChart {...args} />
    </div>
  ),
})

export const Labelled = meta.story({
  name: 'Met het getal boven elke staaf, in het groen van een telling',
  render: () => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Card aria-labelledby="kwartier-kop">
        <Heading id="kwartier-kop" level={2}>
          Wanneer hij scoort
        </Heading>
        <BarChart
          axis={{
            // As on the page: a range does not break after its dash.
            labels: ['1–15', '16–30', '31–45', '46–60', '61–75', '76–90'].map((range, index) => ({
              at: index + 0.5,
              text: range.replace('–', '–\u2060'),
            })),
          }}
          bars={[7, 3, 2, 3, 5, 6].map((value) => ({ label: String(value), tone: 'plain', value }))}
          max={7}
        />
      </Card>
    </div>
  ),
})

export const OtherChart = meta.story({
  name: 'Dezelfde onderdelen, andere grafiek: doelpunten per wedstrijd',
  render: () => <GoalsCard />,
})

export const NoLine = meta.story({
  name: 'Zonder lijn',
  render: () => <GoalsCard trend={false} />,
})

export const Tooltip = meta.story({
  name: 'Met tooltip bij de lijn, open',
  play: async ({ canvasElement }) => {
    const layer = canvasElement.querySelector<HTMLElement>('.hf-bar-chart-pointer')

    if (layer) {
      const box = layer.getBoundingClientRect()

      // Between the places of the tenth and the eleventh match, where the line has a point.
      await userEvent.pointer({
        coords: { clientX: box.left + box.width * 0.3, clientY: box.top + box.height / 2 },
        target: layer,
      })
    }
  },
  render: () => <GoalsCard />,
})

/** Made-up visitors at the home matches against Testclub, one or two a season from 1990. */
const crowds = Array.from({ length: 36 }, (_, index) => 9000 + index * 450 + (index % 5) * 900)

export const LargeNumbers = meta.story({
  name: 'Met getallen van vijf cijfers opzij, en jaren die wegvallen als ze niet passen',
  render: () => (
    <div style={{ maxInlineSize: '36rem' }}>
      <Card aria-labelledby="toeschouwers-kop">
        <Heading id="toeschouwers-kop" level={2}>
          Toeschouwers tegen Testclub
        </Heading>
        <BarChart
          axis={{
            labels: Array.from({ length: 7 }, (_, index) => ({
              at: index * 5 + 0.5,
              optional: true,
              text: String(1990 + index * 5),
            })),
            title: 'Seizoen',
          }}
          bars={crowds.map((value) => ({ tone: 'neutral', value }))}
          max={30000}
          ticks={[10000, 20000, 30000]}
        />
        <Text>Gemiddeld 18.625 toeschouwers per thuiswedstrijd.</Text>
      </Card>
    </div>
  ),
})

/** Made-up places in a table of 18 after each of 34 rounds, place 1 being the best. */
const places = [9, 7, 5, 4, 6, 8, 7, 5, 4, 3, 5, 6, 8, 9, 7, 6, 5, 4, 4, 6, 7, 9, 10, 8, 7, 6, 5, 5, 4, 6, 7, 6, 5, 4]

/**
 * A line of places with place 1 at the top: the chart grows upwards, so a place is turned into
 * a height (`19 - place`). A round without a place is a gap (`null`).
 */
const PlaceLine = ({
  apart,
  dividers = [],
  rounds,
}: {
  apart?: readonly (null | number)[]
  dividers?: readonly number[]
  rounds: readonly (null | number)[]
}) => (
  <div style={{ maxInlineSize: '36rem' }}>
    <Card aria-labelledby="plek-kop">
      <Heading id="plek-kop" level={2}>
        Plek per speelronde
      </Heading>
      <BarChart
        axis={{
          labels: [1, 8, 17, 25, 34].map((round) => ({ at: round - 0.5, text: String(round) })),
          title: 'Speelronde',
        }}
        bars={rounds.map(() => null)}
        dividers={dividers}
        max={18}
        ticks={[18, 10, 1]}
        tickText={(height) => String(19 - height)}
      >
        <BarChart.Trend
          {...(apart && { apart: apart.map((place) => (place === null ? null : 19 - place)) })}
          labels={rounds.map((place, index) =>
            place === null && (apart?.[index] ?? null) === null ? null : (
              <>
                Ronde {index + 1}: <Strong>plek {place ?? apart?.[index]}</Strong>
              </>
            ),
          )}
          values={rounds.map((place) => (place === null ? null : 19 - place))}
        />
      </BarChart>
    </Card>
  </div>
)

export const PlaceFullSeason = meta.story({
  name: 'Lijn met omgekeerde as: een heel seizoen, met eigen plekken op de as en een vet deel in de tooltip',
  render: () => <PlaceLine rounds={places} />,
})

export const PlaceDividers = meta.story({
  name: 'Lijn met omgekeerde as: gestreepte lijnen bij een nieuwe trainer',
  render: () => <PlaceLine dividers={[12, 25]} rounds={places} />,
})

export const PlaceSeasonInProgress = meta.story({
  name: 'Lijn met omgekeerde as: een seizoen dat nog bezig is',
  render: () => <PlaceLine rounds={[...places.slice(0, 12), ...Array.from({ length: 22 }, () => null)]} />,
})

/**
 * Made-up places per season, like the card "Seizoen voor seizoen": the chart ends at place 18
 * of the Eredivisie, and a season in the Eerste divisie goes under the ground, as many places
 * deep as its place. The dotted sand stretch is those seasons, and the numbers start after it.
 */
const seasons = [
  17, 3, 2, 13, 9, 7, 6, 9, 5, 7, 8, 6, 5, 9, 7, 6, 8, 10, 7, 6, 4, 5, 6, 3, 2, 4, 6, 5, 7, 9, 7, 6, 8,
].map((place, index) => ({ league: index === 1 || index === 2 ? 'Eerste divisie' : 'Eredivisie', place }))

const SeasonLine = () => (
  <div style={{ maxInlineSize: '36rem' }}>
    <Card aria-labelledby="seizoen-kop">
      <Heading id="seizoen-kop" level={2}>
        Seizoen voor seizoen
      </Heading>
      <BarChart
        axis={{
          from: 3,
          labelOf: (slot) => String(90 + slot).slice(-2) + '/' + String(91 + slot).slice(-2),
          title: 'Seizoen',
        }}
        bars={seasons.map(() => null)}
        max={18}
        style={{ '--hf-bar-chart-height': '7.5rem' } as CSSProperties}
        ticks={[1, 4, 9, 14, 18]}
        tickText={(height) => String(19 - height)}
      >
        <BarChart.Trend
          apart={seasons.map(({ league, place }) => (league === 'Eredivisie' ? null : -place))}
          labels={seasons.map(({ league, place }, index) => (
            <>
              {String(90 + index).slice(-2)}/{String(91 + index).slice(-2)}: <Strong>plek {place}</Strong>
              {league === 'Eredivisie' ? '' : ` in de ${league}`}
            </>
          ))}
          values={seasons.map(({ league, place }) => (league === 'Eredivisie' ? 19 - place : null))}
        />
      </BarChart>
    </Card>
  </div>
)

export const PlaceApart = meta.story({
  name: 'Lijn met omgekeerde as: seizoenen in een andere competitie, gestippeld in zand door de as heen',
  render: () => <SeasonLine />,
})

export const PlaceOpenPlace = meta.story({
  name: 'Lijn met omgekeerde as: een open plek in de lijn',
  render: () => (
    <PlaceLine rounds={places.map((place, index) => (index === 14 || index === 15 || index > 29 ? null : place))} />
  ),
})

export const PlaceTooltip = meta.story({
  name: 'Lijn met omgekeerde as: tooltip met een vet deel, open',
  play: async ({ canvasElement }) => {
    const layer = canvasElement.querySelector<HTMLElement>('.hf-bar-chart-pointer')

    if (layer) {
      const box = layer.getBoundingClientRect()

      // Round 12, where the line has a point.
      await userEvent.pointer({
        coords: { clientX: box.left + box.width * (11.5 / 34), clientY: box.top + box.height / 2 },
        target: layer,
      })
    }
  },
  render: () => <PlaceLine rounds={places} />,
})

/** Made-up matches by the goals scored and conceded in them: 0, 1, 2, 3 and 4 or more. */
const oneSeason = { clean: 9, conceded: [9, 12, 8, 4, 1], scored: [7, 10, 9, 5, 3] }

/** Made-up totals over many seasons: three digits above the bars on a narrow chart. */
const manySeasons = { clean: 266, conceded: [266, 341, 290, 131, 102], scored: [214, 372, 281, 158, 97] }

type Totals = typeof oneSeason

/** The places 0 to 3 of the axis; the fifth has a short and a long text, and goes with them. */
const placeLabels = [0, 1, 2, 3].map((goals) => ({ at: goals + 0.5, text: String(goals) }))

const pairsOf = (totals: Totals, labelled = true): BarChartPair[] =>
  totals.scored.map((scored, index) => [
    { ...(labelled && { label: String(scored) }), tone: 'plain', value: scored },
    { ...(labelled && { label: String(totals.conceded[index]) }), tone: 'negative', value: totals.conceded[index]! },
  ])

const GoalsInAMatch = ({
  inline,
  max,
  ticks,
  totals,
}: {
  inline: string
  max: number
  ticks: number[]
  totals: Totals
}) => (
  <div style={{ inlineSize: inline, maxInlineSize: '100%' }}>
    <Card aria-labelledby={`wedstrijd-kop-${inline}`}>
      <Heading id={`wedstrijd-kop-${inline}`} level={2}>
        Doelpunten in een wedstrijd
      </Heading>
      <BarChart.WithTable>
        <Text>
          <BarChart.Swatch tone="plain" />
          Gemaakt
          <BarChart.Swatch style={{ marginInlineStart: '1rem' }} tone="negative" />
          Gekregen
        </Text>
        <BarChart
          axis={{
            labels: [...placeLabels, { at: 4.5, text: { long: '4 of meer', short: '4+' } }],
            title: 'Aantal doelpunten',
          }}
          bars={pairsOf(totals)}
          max={max}
          style={{ '--hf-bar-chart-height': '9rem' } as CSSProperties}
          ticks={ticks}
        />
        <Text>
          In <Strong>{totals.scored[0]}</Strong> wedstrijden scoorden we niet. In <Strong>{totals.clean}</Strong>{' '}
          wedstrijden hielden we de nul.
        </Text>
        <DataTable
          caption="Aantal wedstrijden met 0, 1, 2, 3 of 4 en meer doelpunten gemaakt en gekregen"
          columns={['Doelpunten', 'Gemaakt', 'Gekregen']}
          rows={totals.scored.map((scored, index) => ({
            cells: [scored, totals.conceded[index]!],
            header: index === 4 ? '4 of meer' : String(index),
          }))}
          sortable={false}
        />
      </BarChart.WithTable>
    </Card>
  </div>
)

export const Pairs = meta.story({
  args: {
    axis: {
      labels: [...placeLabels, { at: 4.5, text: { long: '4 of meer', short: '4+' } }],
      title: 'Aantal doelpunten',
    },
    bars: pairsOf(oneSeason),
    max: 12,
    ticks: [0, 4, 8, 12],
  },
  name: 'Twee staafjes naast elkaar op één schaal, met legenda en tabel, met besturing',
  render: (args) => (
    <div style={{ maxInlineSize: '46rem' }}>
      <Card aria-labelledby="paren-kop">
        <Heading id="paren-kop" level={2}>
          Doelpunten in een wedstrijd
        </Heading>
        <BarChart.WithTable>
          <Text>
            <BarChart.Swatch tone="plain" />
            Gemaakt
            <BarChart.Swatch style={{ marginInlineStart: '1rem' }} tone="negative" />
            Gekregen
          </Text>
          <BarChart {...args} style={{ '--hf-bar-chart-height': '9rem' } as CSSProperties} />
          <Text>
            In <Strong>7</Strong> wedstrijden scoorden we niet. In <Strong>9</Strong> wedstrijden hielden we de nul.
          </Text>
          <DataTable
            caption="Aantal wedstrijden met 0, 1, 2, 3 of 4 en meer doelpunten gemaakt en gekregen"
            columns={['Doelpunten', 'Gemaakt', 'Gekregen']}
            rows={oneSeason.scored.map((scored, index) => ({
              cells: [scored, oneSeason.conceded[index]!],
              header: index === 4 ? '4 of meer' : String(index),
            }))}
            sortable={false}
          />
        </BarChart.WithTable>
      </Card>
    </div>
  ),
})

export const PairsNarrow = meta.story({
  name: 'Twee staafjes op een smalle kaart, met getallen van drie cijfers, korte tekst en alles onder elkaar',
  render: () => <GoalsInAMatch inline="19rem" max={400} ticks={[]} totals={manySeasons} />,
})

export const PairsWithZeros = meta.story({
  name: 'Twee staafjes met nullen: een stompje met zijn 0',
  render: () => (
    <div style={{ maxInlineSize: '19rem' }}>
      <Card aria-labelledby="nullen-kop">
        <Heading id="nullen-kop" level={2}>
          Doelpunten in een wedstrijd
        </Heading>
        <BarChart
          axis={{
            labels: [...placeLabels, { at: 4.5, text: { long: '4 of meer', short: '4+' } }],
            title: 'Aantal doelpunten',
          }}
          bars={[
            [
              { label: '0', tone: 'plain', value: 0 },
              { label: '1', tone: 'negative', value: 1 },
            ],
            [
              { label: '3', tone: 'plain', value: 3 },
              { label: '2', tone: 'negative', value: 2 },
            ],
            [
              { label: '4', tone: 'plain', value: 4 },
              { label: '5', tone: 'negative', value: 5 },
            ],
            [
              { label: '1', tone: 'plain', value: 1 },
              { label: '2', tone: 'negative', value: 2 },
            ],
            [
              { label: '0', tone: 'plain', value: 0 },
              { label: '0', tone: 'negative', value: 0 },
            ],
          ]}
          max={5}
          style={{ '--hf-bar-chart-height': '9rem' } as CSSProperties}
        />
      </Card>
    </div>
  ),
})

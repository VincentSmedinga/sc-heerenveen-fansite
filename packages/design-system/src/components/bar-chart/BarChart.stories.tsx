import type { CSSProperties } from 'react'

import { expect, userEvent } from 'storybook/test'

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
import { type BarChartSlice, type BarChartSliceName, type BarChartSliceStep, barChartSliceSteps } from './slices'

const meta = preview.meta({
  argTypes: {
    axis: {
      description:
        'De nummers onder de plekken, elk met een streepje erboven, en het bijschrift, of `false` voor niets. Een eigen nummer met `optional` valt weg waar de grafiek te smal is voor alle: eerst om de ander, het eerste blijft altijd.',
    },
    bars: {
      description:
        'De staafjes, één per plek: een staafje of een paar van twee naast elkaar, op dezelfde schaal. `null` is een plek zonder staafje. Met `hatched` heeft een staafje schuine strepen in zijn kleur, voor een getal dat minder zeker is. Met `tooltip` toont het staafje een tooltip als je ernaar wijst of erop tikt.',
    },
    children: { description: 'Lagen op dezelfde grafiek, zoals een `BarChart.Trend`.' },
    dividers: {
      description:
        'Gestreepte verticale lijnen waar iets verandert, zoals een nieuwe trainer: 12 is de lijn tussen de twaalfde en de dertiende plek.',
    },
    max: { description: 'De waarde van een vol staafje. Ook de schaal van de lijn.' },
    min: {
      description:
        'De waarde op de grond van een grafiek zonder staafjes, zodat een lijn die weinig beweegt niet vlak is. Met een `min` boven 0 staan de getallen aan de zijkant op elke breedte. Een grafiek met staafjes begint altijd bij 0.',
    },
    slices: {
      description:
        'Vlakken met een tint en een naam over de plekken, zoals de periodes van de hoofdtrainers. De pagina geeft per naam de rij op elke breedtestap van de grafiek, want het onderdeel meet geen tekst.',
    },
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
          'Twee staafjes op één plek hebben onder de grond elk een letter, zoals V en T, en een `BarChart.Swatch` met dezelfde letter is de sleutel onder de grafiek en in de kopjes van de tabel. `BarChart.WithTable` zet de grafiek en zijn tabel naast elkaar waar de kaart ruimte heeft.',
          'Een staafje kan gearceerd zijn, voor een getal dat minder zeker is; zeg in woorden naast de grafiek wat het patroon betekent.',
          'Het onderdeel weet niets over wat de staafjes meten: de tonen, de schaal en de nummers zijn van de pagina.',
          'Een `BarChart.Trend` tekent er een vloeiende lijn overheen, op dezelfde schaal.',
          'Zonder staafjes mag de as met `min` hoger beginnen dan 0; het getal bij de grond zegt dan waar ze begint.',
          'Met `slices` snijden vlakken met een naam de grafiek in stukken, zoals de periodes van de hoofdtrainers: de lijn loopt eroverheen, en de pagina zegt in welke rij van de zone erboven elke naam staat.',
          'Met `labels` op de lijn volgt een tooltip de aanwijzer en toont de tekst van het dichtstbijzijnde punt; een tik of sleep met de vinger doet hetzelfde.',
          'Moet een smalle grafiek minder plekken tonen, geef dan `BarChart.ByWidth` twee versies: de breedte van de plek kiest er een.',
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
          bars={crowds.map((value) => ({ tone: 'plain', value }))}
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
 * Made-up places per season, like the card "Onze plek per seizoen": the chart ends at place 18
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
        Onze plek per seizoen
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

/** Made-up average ages per season, on a scale that starts above 0. */
const ages = [24.3, 23.8, 23.1, 22.4, 22.9, 23.6, 24.1, 23.2, 22.5, 21.9, 22.8, 23.5]
const ageSeasons = ages.map((_, index) => `${1990 + index}/${String(91 + index).slice(-2)}`)

export const RaisedScale = meta.story({
  name: 'Lijn met een eigen begin: een as die niet bij 0 begint, met de getallen ook op een smalle kaart',
  render: () => (
    <div style={{ maxInlineSize: '20rem' }}>
      <Card aria-labelledby="leeftijd-kop">
        <Heading id="leeftijd-kop" level={2}>
          Gemiddelde leeftijd
        </Heading>
        <Text>
          Van {formatNumber(ages[0]!, 1)} jaar in {ageSeasons[0]} tot {formatNumber(ages.at(-1)!, 1)} in{' '}
          {ageSeasons.at(-1)}.
        </Text>
        <BarChart
          axis={{
            labels: [0, 5, 11].map((index) => ({ at: index + 0.5, optional: true, text: ageSeasons[index]! })),
          }}
          bars={ages.map(() => null)}
          max={25}
          min={21}
          style={{ '--hf-bar-chart-height': '8rem' } as CSSProperties}
          ticks={[21, 22, 23, 24, 25]}
        >
          <BarChart.Trend
            labels={ages.map((age, index) => (
              <>
                {ageSeasons[index]}: <Strong>{formatNumber(age, 1)} jaar</Strong>
              </>
            ))}
            values={ages}
          />
        </BarChart>
      </Card>
    </div>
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

/** Made-up goals for and against per quarter of an hour. */
const quarters = ['1–15', '16–30', '31–45', '46–60', '61–75', '76–90']
const quarterGoals: [number, number][] = [
  [258, 243],
  [272, 295],
  [341, 311],
  [335, 342],
  [379, 361],
  [545, 410],
]

type Totals = typeof oneSeason

/** The places 0 to 3 of the axis; the fifth has a short and a long text, and goes with them. */
const placeLabels = [0, 1, 2, 3].map((goals) => ({ at: goals + 0.5, text: String(goals) }))

const pairsOf = (totals: Totals, labelled = true): BarChartPair[] =>
  totals.scored.map((scored, index) => [
    { ...(labelled && { label: String(scored) }), letter: 'V', tone: 'plain', value: scored },
    {
      ...(labelled && { label: String(totals.conceded[index]) }),
      letter: 'T',
      tone: 'negative',
      value: totals.conceded[index]!,
    },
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
          <BarChart.Swatch letter="V" tone="plain">
            Gemaakt
          </BarChart.Swatch>
          <BarChart.Swatch letter="T" tone="negative">
            Gekregen
          </BarChart.Swatch>
        </Text>
        <Text>
          In <Strong>{totals.scored[0]}</Strong> wedstrijden scoorden we niet. In <Strong>{totals.clean}</Strong>{' '}
          wedstrijden hielden we de nul.
        </Text>
        <DataTable
          caption="Aantal wedstrijden met 0, 1, 2, 3 of 4 en meer doelpunten gemaakt en gekregen"
          columns={[
            'Doelpunten',
            { marker: <BarChart.Swatch letter="V" tone="plain" />, name: 'Gemaakt' },
            { marker: <BarChart.Swatch letter="T" tone="negative" />, name: 'Gekregen' },
          ]}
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
  play: async ({ canvasElement }) => {
    // The number above a bar has the colour of its outcome, as the letter under it has.
    for (const bar of canvasElement.querySelectorAll('.hf-bar-chart-bar-lettered')) {
      const number = bar.querySelector('.hf-bar-chart-bar-label')!
      const letter = bar.querySelector('.hf-bar-chart-bar-letter')!

      await expect(getComputedStyle(number).color).toBe(getComputedStyle(letter).color)
    }

    // The key stands directly under the chart, before the sentence and the table.
    const chart = canvasElement.querySelector('.hf-bar-chart')!

    await expect(chart.nextElementSibling?.querySelector('.hf-bar-chart-key')).not.toBeNull()
  },
  render: (args) => (
    <div style={{ maxInlineSize: '46rem' }}>
      <Card aria-labelledby="paren-kop">
        <Heading id="paren-kop" level={2}>
          Doelpunten in een wedstrijd
        </Heading>
        <BarChart.WithTable>
          <BarChart {...args} style={{ '--hf-bar-chart-height': '9rem' } as CSSProperties} />
          <Text className="hf-bar-chart-keys">
            <BarChart.Swatch letter="V" tone="plain">
              Gemaakt
            </BarChart.Swatch>
            <BarChart.Swatch letter="T" tone="negative">
              Gekregen
            </BarChart.Swatch>
          </Text>
          <Text>
            In <Strong>7</Strong> wedstrijden scoorden we niet. In <Strong>9</Strong> wedstrijden hielden we de nul.
          </Text>
          <DataTable
            caption="Aantal wedstrijden met 0, 1, 2, 3 of 4 en meer doelpunten gemaakt en gekregen"
            columns={[
              'Doelpunten',
              { marker: <BarChart.Swatch letter="V" tone="plain" />, name: 'Gemaakt' },
              { marker: <BarChart.Swatch letter="T" tone="negative" />, name: 'Gekregen' },
            ]}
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

export const PairsTight = meta.story({
  name: 'Zes paren dicht op elkaar, met getallen van drie cijfers op een telefoon van 320 pixels',
  render: () => (
    <div style={{ maxInlineSize: '18rem' }}>
      <Card aria-labelledby="dicht-kop" surface="strong">
        <Heading id="dicht-kop" level={2}>
          Doelpunten per kwartier
        </Heading>
        <BarChart
          axis={{ labels: quarters.map((text, index) => ({ at: index + 0.5, text })) }}
          bars={quarterGoals.map(([scored, conceded]): BarChartPair => [
            { label: String(scored), letter: 'V', tone: 'positive', value: scored },
            { label: String(conceded), letter: 'T', tone: 'negative', value: conceded },
          ])}
          max={545}
          style={{ '--hf-bar-chart-height': '9rem' } as CSSProperties}
          tight
        />
        <Text>
          <BarChart.Swatch letter="V" tone="positive">
            voor
          </BarChart.Swatch>
          <BarChart.Swatch letter="T" tone="negative">
            tegen
          </BarChart.Swatch>
        </Text>
      </Card>
    </div>
  ),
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

const end = (row: number): BarChartSliceName => ({ end: true, row })

const sliceSteps = Object.keys(barChartSliceSteps) as BarChartSliceStep[]

/**
 * The 18 head coaches of the card "Onze plek per seizoen", from 1990/91 on, with their real
 * periods in places (a season is a place: 2.25 is a quarter into 1992/93) and where each name
 * stands on each step of the width, from the narrowest on: a row, `end` for a name at the right
 * edge and `null` for one that is left out. The rows are given by hand here; a page works them
 * out from the width of the text, for the smallest width of each step.
 */
const coaches: BarChartSlice[] = (
  [
    ['Korbach', 0, 2.253, false, [1, 0, 0, 0, 0, 0, 0]],
    ['De Haan', 2.253, 14, false, [2, 1, 1, 1, 1, 1, 1]],
    ['Verbeek', 14, 18, false, [3, 2, 0, 0, 0, 0, 0]],
    ['Sollied', 18, 19.169, false, [4, 1, 1, 1, 1, 1, 0]],
    ['De Jonge', 19.169, 19.592, true, [null, null, null, null, 3, 2, 2]],
    ['Everse', 19.592, 20, true, [null, null, null, 4, 4, 3, 3]],
    ['Jans', 20, 21.914, false, [1, 3, 2, 2, 0, 0, 1]],
    ['Van Basten', 21.914, 24.003, false, [null, end(4), 3, 3, 2, 1, 0]],
    ['Lodeweges', 24.003, 25.306, false, [null, null, 4, 1, 1, 0, 1]],
    ['De Haan', 25.306, 26, true, [null, null, null, null, null, null, 2]],
    ['Streppel', 26, 27.869, false, [null, null, 2, 2, 3, 2, 0]],
    ['Olde Riekerink', 27.869, 28.778, false, [null, null, null, end(4), end(4), 3, 1]],
    ['Jansen', 28.778, 31.567, false, [null, null, end(1), null, null, 1, 0]],
    ['Tobiassen', 31.567, 32, true, [null, null, null, null, end(2), null, 3]],
    ['Van Wonderen', 32, 34, false, [null, null, null, null, null, end(4), 2]],
    ['Van Persie', 34, 34.647, false, [null, null, null, null, null, end(2), end(1)]],
    ['Brugge', 34.647, 34.722, true, [null, null, null, end(3), end(1), end(1), 3]],
    ['Veldman', 34.722, 36.45, false, [end(0), end(0), end(0), end(0), end(0), end(0), end(0)]],
  ] as const
).map(([name, from, to, apart, rows]) => ({
  apart,
  from,
  name,
  places: Object.fromEntries(
    sliceSteps.map((step, index) => {
      const row = rows[index] ?? null

      return [step, typeof row === 'number' ? { row } : row]
    }),
  ) as BarChartSlice['places'],
  to,
}))

/** A slice without a name on any step. */
const unnamed = Object.fromEntries(sliceSteps.map((step) => [step, null])) as BarChartSlice['places']

/** Made-up places for 37 seasons; the second and the third are in the Eerste divisie. */
const coachSeasons = [
  17, 3, 2, 13, 9, 7, 6, 9, 5, 7, 8, 6, 5, 9, 7, 6, 8, 10, 7, 6, 4, 5, 6, 3, 2, 4, 6, 5, 7, 9, 7, 6, 8, 5, 3, 6, 4,
].map((place, index) => ({ league: index === 1 || index === 2 ? 'Eerste divisie' : 'Eredivisie', place }))

const CoachSlices = ({ inline, slices = coaches }: { inline: string; slices?: readonly BarChartSlice[] }) => (
  <div style={{ maxInlineSize: inline }}>
    <Card aria-labelledby="trainers-kop">
      <Heading id="trainers-kop" level={2}>
        Onze plek per seizoen
      </Heading>
      <BarChart
        axis={{
          from: 3,
          labelOf: (slot) => String(90 + slot).slice(-2) + '/' + String(91 + slot).slice(-2),
          title: 'Seizoen',
        }}
        bars={coachSeasons.map(() => null)}
        max={18}
        slices={slices}
        style={{ '--hf-bar-chart-height': '8.125rem' } as CSSProperties}
        ticks={[1, 9, 18]}
        tickText={(height) => String(19 - height)}
      >
        <BarChart.Trend
          apart={coachSeasons.map(({ league, place }) => (league === 'Eredivisie' ? null : -place))}
          values={coachSeasons.map(({ league, place }) => (league === 'Eredivisie' ? 19 - place : null))}
        />
      </BarChart>
      <Text appearance="meta">
        De vlakken zijn de hoofdtrainers. <em>Cursief</em> is interim.
      </Text>
    </Card>
  </div>
)

export const Slices = meta.story({
  name: 'Vlakken met namen: de hoofdtrainers, op een brede kaart, vier rijen',
  render: () => <CoachSlices inline="70rem" />,
})

export const SlicesMedium = meta.story({
  name: 'Vlakken met namen op een kaart van een tablet, vijf rijen, twee namen die wegblijven',
  render: () => <CoachSlices inline="40rem" />,
})

export const SlicesPhone = meta.story({
  name: 'Vlakken met namen op een telefoon van 320 pixels, vijf rijen en acht namen die wegblijven',
  render: () => <CoachSlices inline="18rem" />,
})

export const SlicesNarrow = meta.story({
  name: 'Vlakken met namen op een heel smalle grafiek, zoals op een telefoon met grote tekst',
  render: () => <CoachSlices inline="9rem" />,
})

export const SlicesDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Vlakken met namen in donker: de tinten, de haarlijnen en de rand om de namen',
  render: () => <CoachSlices inline="70rem" />,
})

export const SlicesWithoutNames = meta.story({
  name: 'Vlakken zonder naam en zonder plek in de grafiek: alleen de haarlijnen en tinten',
  render: () => (
    <CoachSlices
      inline="40rem"
      slices={[
        { from: 0, name: 'Eerste', places: unnamed, to: 10.5 },
        { from: 10.5, name: 'Tweede', places: unnamed, to: 10.52 },
        { apart: true, from: 10.52, name: 'Derde', places: unnamed, to: 20 },
        { from: 36, name: 'Buiten', places: unnamed, to: 40 },
      ]}
    />
  ),
})

/** A made-up share of matches without a goal against per season, in percent. */
const shares = [
  4, 10, 10, 4, 8, 14, 30, 48, 62, 57, 44, 40, 40, 44, 58, 52, 52, 40, 63, 55, 37, 22, 55, 49, 49, 53, 46, 31, 55, 60,
  38, 43, 55, 63, 40, 50, 45,
]
const uncertain = new Set([10, 11, 12, 13, 14, 16, 19, 20, 21, 22, 31, 33])

const ShareCard = ({ inline }: { inline: string }) => (
  <div style={{ maxInlineSize: inline }}>
    <Card aria-labelledby="nul-kop">
      <Heading id="nul-kop" level={2}>
        De nul gehouden door de jaren
      </Heading>
      <BarChart
        axis={{
          labels: [0, 10, 20, 30, 36].map((index) => ({ at: index + 0.5, text: `${1990 + index}` })),
        }}
        bars={shares.map((value, index) => ({
          hatched: uncertain.has(index),
          tone: 'plain',
          tooltip: (
            <>
              {`${1990 + index}: `}
              <Strong>{`${value}%`}</Strong>
            </>
          ),
          value,
        }))}
        max={100}
        ticks={[0, 50, 100]}
      />
      <Text appearance="meta">Gearceerd: een seizoen waarvan niet elke wedstrijd bekend is. 12 van de 37.</Text>
    </Card>
  </div>
)

export const Hatched = meta.story({
  name: 'Gearceerde staafjes voor getallen die minder zeker zijn, naast gewone',
  render: () => <ShareCard inline="46rem" />,
})

export const BarTooltip = meta.story({
  name: 'Met tooltip bij een staafje, open',
  play: async ({ canvasElement }) => {
    const layer = canvasElement.querySelector<HTMLElement>('.hf-bar-chart-pointer')

    if (layer) {
      const box = layer.getBoundingClientRect()

      // At the nineteenth bar, the highest of the solid ones.
      await userEvent.pointer({
        coords: { clientX: box.left + box.width * (18.5 / shares.length), clientY: box.top + box.height / 2 },
        target: layer,
      })
    }
  },
  render: () => <ShareCard inline="46rem" />,
})

export const HatchedPhone = meta.story({
  name: 'Gearceerde staafjes op een smalle kaart, waar een staafje maar een paar pixels breed is',
  render: () => <ShareCard inline="18rem" />,
})

export const HatchedDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Gearceerde staafjes in donker: de strepen blijven in de kleur van het staafje',
  render: () => <ShareCard inline="46rem" />,
})

const visitors = [150, 268, 131, 118, 142, 97, 76, 188, 305, 162, 149, 158, 214]

const lastDays = (count: number) => (
  <BarChart
    bars={visitors.slice(-count).map((value) => ({ label: formatNumber(value), tone: 'plain' as const, value }))}
    max={Math.max(...visitors)}
  />
)

/** Seven places where the card is narrow, thirteen where it has room. */
export const ByWidth = meta.story({
  args: { bars: [], max: 1 },
  parameters: { controls: { disable: true } },
  render: () => (
    <Card>
      <BarChart.ByWidth
        narrow={
          <>
            {lastDays(7)}
            <Text appearance="meta">De laatste zeven dagen.</Text>
          </>
        }
        wide={
          <>
            {lastDays(13)}
            <Text appearance="meta">De laatste dertien dagen.</Text>
          </>
        }
      />
    </Card>
  ),
})

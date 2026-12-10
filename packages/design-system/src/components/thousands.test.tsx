import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BarChart } from './bar-chart/BarChart'
import { CheckboxGroup } from './checkbox-group/CheckboxGroup'
import { DataTable } from './data-table/DataTable'
import { DiscussionItem } from './discussion-item/DiscussionItem'
import { DonutChart } from './donut-chart/DonutChart'
import { Pagination } from './pagination/Pagination'
import { PlaceCell } from './place-cell/PlaceCell'
import { PlayerFiguresTable } from './player-figures-table/PlayerFiguresTable'
import { PredictionCrowd } from './prediction-crowd/PredictionCrowd'
import { RecordTable } from './record-table/RecordTable'
import { signedNumber } from './table-columns'
import { TopScorersTable } from './top-scorers-table/TopScorersTable'

// A component that prints a count writes it with a point between the thousands from 1.000, also
// with four digits (#1760). A number that sizes or places something stays a plain number.

describe('a count from 1.000 in a component', () => {
  it('has a point beside the choice of a CheckboxGroup, and not in its value', () => {
    const html = renderToStaticMarkup(
      <CheckboxGroup legend="Competitie" name="c" options={[{ count: 1419, label: 'Beker', value: '2000' }]} />,
    )

    expect(html).toContain('>1.419</span>')
    expect(html).toContain('value="2000"')
  })

  it('has a point in the ring of a DonutChart and in the text of its slices', () => {
    const html = renderToStaticMarkup(
      <DonutChart
        slices={[
          { label: 'Voor', value: 1724 },
          { label: 'Tegen', value: 1676 },
        ]}
        title="Doelpunten"
      />,
    )

    expect(html).toMatch(/hf-donut-chart-total" style="[^"]*">3\.400</u)
    expect(html).toContain('hf-donut-chart-value">1.724<')
  })

  it('has a point at the side of a BarChart without a notation of its own', () => {
    const html = renderToStaticMarkup(<BarChart bars={[null]} max={2000} ticks={[1000, 2000]} />)

    expect(html).toContain('>1.000<')
    expect(html).toContain('>2.000<')
  })

  it('has a point in the goals of a TopScorersTable, which holds minutes too', () => {
    const html = renderToStaticMarkup(
      <TopScorersTable
        caption="Minuten"
        rows={[{ goals: 3060, players: [{ id: 1, surname: 'Proefman' }], position: 1 }]}
      />,
    )

    expect(html).toContain('>3.060')
  })

  it('has a point in the minutes of a PlayerFiguresTable', () => {
    const html = renderToStaticMarkup(
      <PlayerFiguresTable
        caption="Alle spelers"
        rows={[
          {
            assists: 1,
            goals: 2,
            id: 1,
            minutes: 3060,
            played: 34,
            red: 0,
            started: 34,
            substituted: 0,
            surname: 'Proefman',
            yellow: 1,
          } as never,
        ]}
      />,
    )

    expect(html).toContain('>3.060<')
  })

  it('has a point in the figures of a RecordTable and in a goal difference with its sign', () => {
    const row = { drawn: 1001, goalDifference: 1200, lost: 1002, name: 'Thuis', played: 3203, won: 1200 }
    const html = renderToStaticMarkup(<RecordTable caption="Onze uitslagen" rows={[row]} total={row} />)

    expect(html).toContain('>3.203<')
    expect(html).toContain('>+1.200<')
    expect(signedNumber(-1200)).toBe('−1.200')
    expect(signedNumber(0)).toBe('0')
  })

  it('has a point in the fans per outcome and per score of a PredictionCrowd', () => {
    const html = renderToStaticMarkup(
      <PredictionCrowd outcomes={{ draws: 1001, losses: 1002, wins: 1003 }} scores={[{ count: 1004, label: '2–1' }]}>
        Fans voorspelden deze wedstrijd.
      </PredictionCrowd>,
    )

    for (const figure of ['1.001', '1.002', '1.003', '1.004']) {
      expect(html).toContain(figure)
    }
  })

  it('has a point in a cell of a DataTable that is a number', () => {
    const html = renderToStaticMarkup(
      <DataTable caption="Doelpunten" columns={['Seizoen', 'Aantal']} rows={[{ cells: [1200], header: '2001/02' }]} />,
    )

    expect(html).toContain('>1.200<')
  })

  it('has a point in the replies of a DiscussionItem', () => {
    const html = renderToStaticMarkup(
      <DiscussionItem dateTime="2026-11-30T12:00:00Z" href="/x" replies={1200} time="13:00" title="Proef" />,
    )

    expect(html).toContain('1.200 reacties')
  })

  it('has a point in a place from 1.000, also in the words of a shared place', () => {
    const html = renderToStaticMarkup(
      <table>
        <tbody>
          <tr>
            <PlaceCell position={1001} />
          </tr>
          <tr>
            <PlaceCell position={1001} shared />
          </tr>
        </tbody>
      </table>,
    )

    expect(html).toContain('>1.001</td>')
    expect(html).toContain('gedeeld 1.001<')
  })

  it('has a point in the pages of a Pagination', () => {
    const html = renderToStaticMarkup(<Pagination current={1001} label="Pagina’s" total={1200} />)

    expect(html.replaceAll('<!-- -->', '')).toContain('Pagina 1.001 van 1.200')
  })
})

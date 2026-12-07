import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CupEnding } from './cup-endings'

import { CupEndingsCard } from './CupEndingsCard'
import { withoutIcons } from './without-icons'

const card = (endings: CupEnding[]) => withoutIcons(renderToStaticMarkup(<CupEndingsCard endings={endings} />))

const endings: CupEnding[] = [
  { drawn: 2, label: 'In 90 minuten', lost: 32, played: 103, won: 69 },
  { drawn: 0, label: 'Na verlenging', lost: 2, played: 10, won: 8 },
  { drawn: 0, label: 'Na strafschoppen', lost: 0, played: 0, won: 0 },
]

/** The text of each row of the table: the ending and the numbers. */
const rowsOf = (html: string) =>
  [...html.matchAll(/<tr>(.*?)<\/tr>/gs)]
    .slice(1)
    .map(([, row]) =>
      [...(row ?? '').matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)]
        .map(([, cell]) => cell?.replaceAll(/<[^>]*>/g, ''))
        .join(' '),
    )

describe('the card Verlenging en strafschoppen', () => {
  it('has the heading of level 2 with its anchor, on the soft surface, and a table with a caption', () => {
    const html = card(endings)

    expect(html).toMatch(/<section class="[^"]*hf-card-soft[^"]*" aria-labelledby="verlenging-en-strafschoppen"/)
    expect(html).toMatch(/<h2[^>]* id="verlenging-en-strafschoppen"[^>]*>(?:<[^>]+>)*Verlenging en strafschoppen/)
    expect(html).toContain('<caption class="hf-visually-hidden">Hoe de bekerwedstrijden van sc Heerenveen afliepen')
    expect(html).toMatch(/<th scope="col">Afloop<\/th>/)
  })

  it('has a row for each ending in its fixed order, with a row header, a row of 0 too', () => {
    const html = card(endings)

    expect(rowsOf(html)).toEqual(['In 90 minuten 103 69 2 32', 'Na verlenging 10 8 0 2', 'Na strafschoppen 0 0 0 0'])
    expect(html).toContain('<th scope="row">Na strafschoppen</th>')
    // The rows keep their order, so the headers are not buttons that sort.
    expect(html).not.toContain('hf-sortable')
  })

  it('has the legend of the columns and says what it counts', () => {
    const html = card(endings)

    const legend = [...html.matchAll(/<span class="hf-table-legend-head">\s*(.*?)<\/span>/g)].map(([, word]) => word)

    expect(legend).toEqual(['gespeeld', 'winst', 'gelijk', 'verlies'])
    expect(html).toContain(
      'Alle gespeelde bekerwedstrijden, ook die van de groepsfase. Winst na strafschoppen telt als winst.',
    )
  })

  it('is not there without a played cup match', () => {
    expect(card(endings.map((ending) => ({ ...ending, drawn: 0, lost: 0, played: 0, won: 0 })))).toBe('')
  })
})

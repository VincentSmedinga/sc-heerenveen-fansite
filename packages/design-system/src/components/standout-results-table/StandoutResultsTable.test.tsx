import { render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, role } from '../../tokens/colourRoles'
import { StandoutResultsTable, type StandoutResultsTableRow } from './StandoutResultsTable'

const rows: StandoutResultsTableRow[] = [
  {
    away: { awayGoals: 1, homeGoals: 3 },
    club: 'Proef Boys',
    home: { awayGoals: 1, homeGoals: 2, standout: true },
    position: 1,
  },
  { away: { awayGoals: 2, homeGoals: 2 }, club: 'Testdorp FC', home: 'to-play', position: 2 },
  { club: 'sc Heerenveen', own: true, position: 3 },
  { away: 'not-played', club: 'Voorbeeld United', home: { awayGoals: 2, homeGoals: 0 }, position: 4 },
  {
    away: { awayGoals: 0, homeGoals: 1 },
    club: 'Oefenstad',
    home: { awayGoals: 1, homeGoals: 1, standout: true },
    position: 4,
  },
]

// jsdom doesn't apply container queries, so the test reads the file, without the comments.
const css = readFileSync(join(import.meta.dirname, 'standout-results-table.css'), 'utf8').replaceAll(
  /\/\*.*?\*\//gsu,
  '',
)

const cellText = (cell: Element) => cell.textContent

const renderTable = () => render(<StandoutResultsTable caption="Eredivisie 2025/26" rows={rows} />)

describe('StandoutResultsTable', () => {
  it('is a table with a caption and the headers #, Club, thuis and uit', () => {
    renderTable()

    const table = screen.getByRole('table', { name: 'Eredivisie 2025/26' })
    const headers = within(table).getAllByRole('columnheader')

    expect(headers.map((header) => header.textContent)).toEqual(['#positie', 'Club', 'thuis', 'uit'])
    expect(headers[0]?.querySelector('[aria-hidden="true"]')?.textContent).toBe('#')
    expect(headers[2]?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(headers[3]?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('has a row per club in the order given, with the club as the row header', () => {
    renderTable()

    expect(screen.getAllByRole('rowheader').map(cellText)).toEqual([
      'Proef Boys',
      'Testdorp FC',
      'sc Heerenveen (onze club)',
      'Voorbeeld United',
      'Oefenstad',
    ])
  })

  it('keeps its roles on every part, so a row on two lines is still a row of a table', () => {
    const { container } = renderTable()

    expect(container.querySelector('table')?.getAttribute('role')).toBe('table')
    expect([...container.querySelectorAll('thead, tbody')].map((group) => group.getAttribute('role'))).toEqual([
      'rowgroup',
      'rowgroup',
    ])
    expect([...container.querySelectorAll('tr')].every((row) => row.getAttribute('role') === 'row')).toBe(true)
    expect([...container.querySelectorAll('tbody td')].every((cell) => cell.getAttribute('role') === 'cell')).toBe(true)
  })

  it('shows the score as played, home club first, with the outcome for us from our side', () => {
    const { container } = renderTable()
    const blocks = [...container.querySelectorAll('.hf-standout-results-score')]

    // Proef Boys: 2–1 at home is a win, 3–1 away is a loss; Testdorp FC away 2–2 is a draw;
    // Voorbeeld United 0–2 at home is a loss; Oefenstad 1–1 at home a draw, 1–0 away a loss.
    expect(blocks.map((block) => block.firstChild?.textContent)).toEqual(['2–1', '3–1', '2–2', '0–2', '1–1', '1–0'])
    expect(blocks.map((block) => block.className.match(/hf-standout-results-(win|draw|loss)/u)?.[1])).toEqual([
      'win',
      'loss',
      'draw',
      'loss',
      'draw',
      'loss',
    ])
  })

  it('says the outcome after the score, and ", opvallend" for a result that stands out', () => {
    renderTable()

    const proefBoys = screen.getByRole('rowheader', { name: 'Proef Boys' }).closest('tr')!
    const cells = within(proefBoys).getAllByRole('cell')

    expect(cells[1]?.textContent).toBe('2–1, winst, opvallend!')
    expect(cells[2]?.textContent).toBe('3–1, verlies')
    expect(cells[1]?.querySelector('.hf-visually-hidden')?.textContent).toBe(', winst, opvallend')
  })

  it('hides the "!" of the mark and only marks a result that stands out', () => {
    const { container } = renderTable()
    const marks = [...container.querySelectorAll('.hf-standout-results-mark')]

    expect(marks).toHaveLength(2)
    expect(marks.every((mark) => mark.getAttribute('aria-hidden') === 'true')).toBe(true)
    expect(marks.map((mark) => mark.parentElement?.classList.contains('hf-standout-results-standout'))).toEqual([
      true,
      true,
    ])
  })

  it('has a dash for a match without a score, with "nog te spelen" or "niet gespeeld"', () => {
    renderTable()

    const testdorp = within(screen.getByRole('rowheader', { name: 'Testdorp FC' }).closest('tr')!).getAllByRole('cell')
    const voorbeeld = within(screen.getByRole('rowheader', { name: 'Voorbeeld United' }).closest('tr')!).getAllByRole(
      'cell',
    )

    expect(testdorp[1]?.querySelector('[aria-hidden="true"]')?.textContent).toBe('–')
    expect(testdorp[1]?.querySelector('.hf-visually-hidden')?.textContent).toBe('nog te spelen')
    expect(testdorp[1]?.querySelector('.hf-standout-results-score')).toBeNull()
    expect(voorbeeld[2]?.querySelector('.hf-visually-hidden')?.textContent).toBe('niet gespeeld')
  })

  it('gives our own row the look of our row in the standings and empty result cells', () => {
    renderTable()

    const own = screen.getByRole('rowheader', { name: /^sc Heerenveen/u }).closest('tr')!

    expect([...own.classList]).toEqual(['hf-highlight', 'hf-standings-table-own', 'hf-standout-results-own'])
    expect(within(own).getAllByRole('cell').slice(1).map(cellText)).toEqual(['', ''])
  })

  it('shows a shared place as the ellipsis of PlaceCell', () => {
    renderTable()

    const oefenstad = screen.getByRole('rowheader', { name: 'Oefenstad' }).closest('tr')!

    expect(within(oefenstad).getAllByRole('cell')[0]?.textContent).toBe('⋮gedeeld 4')
  })

  it('has a legend with thuis, uit and opvallende uitslag, its signs hidden', () => {
    const { container } = renderTable()
    const legend = container.querySelector('p.hf-meta.hf-standout-results-legend')!

    expect(legend.textContent?.replaceAll(/\s+/gu, ' ').trim()).toBe('thuis uit! opvallende uitslag')
    expect(legend.querySelector('.hf-standout-results-legend-mark')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('says in the legend what the caller calls a result that stands out', () => {
    const { container } = render(
      <StandoutResultsTable
        caption="Eredivisie 2025/26"
        rows={rows}
        standoutName="opvallend: winst 5+ plekken hoger"
      />,
    )

    expect(container.querySelector('.hf-standout-results-legend')?.textContent?.replaceAll('\u00a0', ' ')).toContain(
      '! opvallend: winst 5+ plekken hoger',
    )
  })

  it('has nothing to click: only the block that scrolls can take the focus, to scroll it', () => {
    const { container } = renderTable()

    expect(container.querySelectorAll('a, button')).toHaveLength(0)
    expect([...container.querySelectorAll('[tabindex]')].map((element) => element.className)).toEqual([
      'hf-table-block hf-table-scroll',
    ])
  })

  it('makes its block the container of its own width, and runs a row over two lines under 17em', () => {
    expect(css).toMatch(/\.hf-standout-results \{[^}]*container: hf-standout-results \/ inline-size;/u)
    expect(css).toMatch(
      /@container hf-standout-results \(inline-size < 17em\) \{[^@]*\.hf-standout-results-table tr \{[^}]*display: grid;[^}]*'place club club'\s*'home home away'/u,
    )
  })

  it('puts the table in a block that scrolls, which is never wider than the card', () => {
    const { container } = renderTable()

    expect(container.querySelector('.hf-standout-results > .hf-table-scroll > table')).not.toBeNull()
    expect(css).toMatch(/\.hf-standout-results \{[^}]*grid-template-columns: minmax\(0, 1fr\);/u)
  })

  it('keeps room for the mark behind the last block, in a row on one line and on two', () => {
    // Every cell has the space of every table, so the block of the last column has it too.
    expect(css).not.toMatch(/padding-inline(?:-end)?: (?:0|var\(--hf-space-xs\));/u)
  })

  it('never gives a club name a hyphen, and breaks it only as the last way out, as body.css does', () => {
    expect(css).toMatch(/th\.hf-standout-results-club \{[^}]*hyphens: manual;/u)
    expect(css).not.toMatch(/hyphens: auto|overflow-wrap: (anywhere|break-word)/u)
  })

  it('takes the block from the outcome tokens, with a ring and a mark in the colour of the outcome', () => {
    for (const outcome of ['win', 'draw', 'loss']) {
      expect(css).toMatch(
        new RegExp(
          `\\.hf-standout-results-${outcome} \\{[^}]*background-color: var\\(--hf-colour-background-outcome-${outcome}\\);[^}]*color: var\\(--hf-colour-outcome-${outcome}\\);`,
          'u',
        ),
      )
    }

    expect(css).toMatch(/\.hf-standout-results-standout \{[^}]*box-shadow: inset 0 0 0 2px currentcolor;/u)

    for (const outcome of ['win', 'draw', 'loss']) {
      expect(css).toMatch(
        new RegExp(
          `\\.hf-standout-results-${outcome} \\.hf-standout-results-mark \\{[^}]*background-color: var\\(--hf-colour-outcome-${outcome}\\);[^}]*color: var\\(--hf-colour-background-outcome-${outcome}\\);`,
          'u',
        ),
      )
    }
  })

  it('shows the block, the ring and the mark in forced colours', () => {
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{[^@]*\.hf-standout-results-score \{[^}]*border-color: CanvasText;[^}]*\}[^@]*\.hf-standout-results-standout \{[^}]*border-width: 3px;[^@]*background-color: CanvasText;[^}]*color: Canvas;/u,
    )
  })

  it.each(['light', 'dark'] as const)('reaches 4.5:1 for the score and the "!" on its block in %s', (theme) => {
    for (const outcome of ['win', 'draw', 'loss']) {
      expect(
        contrast(role(`outcome-${outcome}`)[theme], role(`background-outcome-${outcome}`)[theme]),
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(['light', 'dark'] as const)('reaches 3:1 for the ring and the mark against the card in %s', (theme) => {
    for (const outcome of ['win', 'draw', 'loss']) {
      expect(contrast(role(`outcome-${outcome}`)[theme], role('background-surface')[theme])).toBeGreaterThanOrEqual(3)
    }
  })

  it('puts the place above the club, which never breaks a word, in a very narrow block (#2981)', () => {
    const narrow = css.slice(css.indexOf('@container hf-standout-results (inline-size < 13em)'))

    expect(narrow).toMatch(/grid-template-areas:\s*'place place place'\s*'club club club'\s*'home away \.';/u)
    expect(narrow).toMatch(/th\.hf-standout-results-club \{\s*overflow-wrap: normal;/u)
    expect(narrow).toMatch(/\.hf-standout-results-place \{[^}]*text-align: start;/u)
  })
})

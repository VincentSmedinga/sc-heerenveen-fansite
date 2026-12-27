import { fireEvent, screen, within } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { RefereeList, type RefereeListReferee } from './RefereeList'

const match = {
  competition: 'UEFA Cup',
  date: '2012-12-12',
  dateText: '12 dec 2012',
  id: 1,
  match: { goalsAgainst: 1, goalsFor: 2, home: false, href: '/wedstrijden/een', opponent: 'Testclub' },
}

const referees: RefereeListReferee[] = [
  { country: 'AT', givenName: 'Lukas', id: 'a', matches: [match], surname: 'Brandner', years: '2012' },
  {
    country: null,
    givenName: 'Proef',
    id: 'b',
    matches: [
      { ...match, id: 2, match: { ...match.match, href: undefined } },
      { ...match, id: 3 },
    ],
    surname: 'Zonderland',
    years: '2004–2012',
  },
]

const rows = () => screen.getAllByRole('list')[0]!.querySelectorAll(':scope > li')

describe('RefereeList', () => {
  it('shows each match as a ShortMatch, with what happened after extra time', () => {
    const [first] = referees
    const extra = { ...match.match, extraTime: true, goalsAgainst: 1, goalsFor: 1 }
    render(
      <RefereeList
        referees={[
          {
            ...first!,
            matches: [
              { ...match, id: 4, match: { ...extra, extraTime: true } },
              { ...match, id: 5, match: { ...extra, penaltiesAgainst: 3, penaltiesFor: 5 } },
            ],
          },
        ]}
      />,
    )

    const lines = [...document.querySelectorAll('.hf-referee-list-match')]

    expect(lines.map((line) => line.querySelector('.hf-short-match')?.textContent)).toEqual([
      'Testclub uit 1–1, 1 tegen 1, na verlenging, gelijkgespeeld\u00a0n.v.',
      'Testclub uit 1–1, 1 tegen 1, na verlenging, na strafschoppen 3 tegen 5, gewonnen (3–5\u00a0n.s.)',
    ])
    expect(lines[0]?.querySelector('.hf-meta')?.textContent).toBe('12 dec 2012, · UEFA Cup')
  })

  it('reads the day once when the name of the link has it already (#2747)', () => {
    const linked = { ...match, match: { ...match.match, linkContext: match.dateText } }
    render(<RefereeList referees={[{ ...referees[0]!, matches: [linked] }]} />)

    expect(document.querySelector('.hf-referee-list-match time')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('reads the country before the name and shows the flag as decoration', () => {
    render(<RefereeList referees={referees} />)

    const [first] = rows()

    expect(first?.textContent).toContain('Oostenrijk, Lukas Brandner')
    expect(first?.querySelector('img.hf-flag')?.getAttribute('alt')).toBe('')
  })

  it('keeps an empty place for an unknown country, without a country in the text', () => {
    render(<RefereeList referees={referees} />)

    const second = rows()[1]!

    expect(second.querySelector('span.hf-flag')).not.toBeNull()
    expect(second.querySelector('img')).toBeNull()
    expect(second.querySelector('.hf-referee-list-name')?.textContent).toBe('Proef Zonderland 2004–2012')
  })

  it('counts the matches, with the word for a screen reader', () => {
    render(<RefereeList referees={referees} />)

    expect(rows()[0]?.querySelector('.hf-referee-list-row > .hf-referee-list-count')?.textContent).toBe('1 wedstrijd')
    expect(rows()[1]?.querySelector('.hf-referee-list-row > .hf-referee-list-count')?.textContent).toBe('2 wedstrijden')
  })

  it('opens and closes the matches with the arrow, which says which', () => {
    render(<RefereeList referees={referees} />)

    const button = screen.getByRole('button', { name: 'Wedstrijden van Lukas Brandner' })

    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('list', { name: 'Wedstrijden van Lukas Brandner' })).toBeNull()

    fireEvent.click(button)

    expect(button.getAttribute('aria-expanded')).toBe('true')
    const list = screen.getByRole('list', { name: 'Wedstrijden van Lukas Brandner' })
    const link = within(list).getByRole('link')

    expect(link.getAttribute('href')).toBe('/wedstrijden/een')
    expect(link.textContent).toContain('Testclub uit 1–2')
  })

  it('has no arrow and shows every match in the server markup', () => {
    const container = document.createElement('div')
    container.innerHTML = renderToStaticMarkup(<RefereeList referees={referees} />)

    expect(container.querySelector('button')).toBeNull()
    expect(container.querySelectorAll('.hf-referee-list-panel[hidden]')).toHaveLength(0)
    expect(container.querySelectorAll('.hf-referee-list-match')).toHaveLength(3)
  })

  it('makes no link of the name or of a match without a page', () => {
    render(<RefereeList referees={referees} />)

    expect(screen.getByText('Brandner').closest('a')).toBeNull()
    expect(document.querySelectorAll('a')).toHaveLength(2)
  })
})

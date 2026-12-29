import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { type GradedMatch, GradeList } from './GradeList'

const match = { goalsAgainst: 0, goalsFor: 4, home: true, opponent: 'Testclub' }

const items: GradedMatch[] = [
  {
    detail: '10 apr 2004',
    grade: '8,9',
    key: 'a',
    mark: <span>uitblinker</span>,
    match: { ...match, href: '#een', linkContext: '10 apr 2004' },
  },
  { detail: 'Beker · 3 apr 2004', grade: '6,0', key: 'b', match },
]

describe('GradeList', () => {
  it('has an item per match: the grade first, then the match, the line and the mark at its end', () => {
    render(<GradeList aria-label="De wedstrijden" items={items} />)

    expect(screen.getByRole('list', { name: 'De wedstrijden' })).toBeTruthy()

    const [first, second] = screen.getAllByRole('listitem')

    expect(first?.textContent).toMatch(/^Cijfer 8,9Testclub thuis .*10 apr 2004 uitblinker$/)
    expect(second?.textContent).toMatch(/^Cijfer 6,0Testclub thuis .*Beker · 3 apr 2004$/)
  })

  it('hides the word before the grade from the eye', () => {
    render(<GradeList items={items} />)

    expect(screen.getAllByText('Cijfer')[0]?.classList).toContain('hf-visually-hidden')
  })

  it('ends the name of the link on the words of the match', () => {
    render(<GradeList items={items} />)

    expect(screen.getByRole('link').textContent).toMatch(/, gewonnen, 10 apr 2004$/)
  })

  it('puts the grade above the match where the list is narrow', () => {
    const css = readFileSync(join(import.meta.dirname, 'grade-list.css'), 'utf8')

    expect(css).toContain('container: hf-grade-list / inline-size;')
    expect(css.slice(css.indexOf('@container hf-grade-list (inline-size < 13rem)'))).toMatch(
      /\.hf-grade-list-item \{\s*grid-template-columns: minmax\(0, 1fr\);/,
    )
  })
})

import { screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { type CareerPeriod, CareerTimeline } from './CareerTimeline'

const periods: CareerPeriod[] = [
  {
    gap: '2010/11: niet in de selectie',
    seasons: [
      {
        competitions: 'Eredivisie en KNVB beker',
        current: true,
        href: '#2009',
        moment: {
          match: { goalsAgainst: 0, goalsFor: 3, home: true, href: '#wedstrijd', opponent: 'Testclub' },
          note: '10 april 2004 · hattrick in zeven minuten',
        },
        number: '35',
        remark: 'Geen opstellingen van dit seizoen.',
        season: '2009/10',
      },
    ],
    years: '2007–2010',
  },
  { seasons: [{ href: '#2003', season: '2003/04' }], years: '2003–2004' },
]

describe('CareerTimeline', () => {
  it('is a list of periods with a heading each, and a list of seasons with a heading each in it', () => {
    render(<CareerTimeline level={2} periods={periods} />)

    expect(screen.getByRole('heading', { level: 2, name: '2007–2010' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 3, name: '2009/10' })).toBeTruthy()
    expect(screen.getAllByRole('list')).toHaveLength(3)
  })

  it('puts the seasons one level below the periods', () => {
    render(<CareerTimeline level={3} periods={periods} />)

    expect(screen.getByRole('heading', { level: 4, name: '2009/10' })).toBeTruthy()
  })

  it('shows the gap, the number, the label, the competitions, the moment and the remark', () => {
    render(<CareerTimeline level={2} periods={periods} />)

    expect(screen.getByText('2010/11: niet in de selectie')).toBeTruthy()
    expect(screen.getByText('rugnummer 35')).toBeTruthy()
    expect(screen.getByText('Dit seizoen')).toBeTruthy()
    expect(screen.getByText('Eredivisie en KNVB beker')).toBeTruthy()
    expect(screen.getByRole('link', { name: /^Testclub thuis/u }).getAttribute('href')).toBe('#wedstrijd')
    expect(document.querySelector('.hf-career-moment-note')?.textContent).toBe(
      '10 april 2004 · hattrick in zeven minuten',
    )
    expect(screen.getByText('Geen opstellingen van dit seizoen.')).toBeTruthy()
  })

  // The class balances the lines of the remark (see text.css).
  it('gives the remark the style of a remark in a card', () => {
    render(<CareerTimeline level={2} periods={periods} />)

    expect(screen.getByText('Geen opstellingen van dit seizoen.').classList).toContain('hf-text-remark')
  })

  it('leaves no empty line for a season with only the season', () => {
    const { container } = render(<CareerTimeline level={2} periods={[periods[1] as CareerPeriod]} />)
    const season = container.querySelector('.hf-career-season') as HTMLElement

    expect(within(season).getByRole('link', { name: '2003/04' })).toBeTruthy()
    expect(season.querySelectorAll('p')).toHaveLength(0)
    expect(container.querySelector('.hf-career-gap')).toBeNull()
  })

  it('shows a moment without a page as plain text, not as a link', () => {
    const { container } = render(
      <CareerTimeline
        level={2}
        periods={[
          {
            seasons: [
              {
                href: '#2003-04',
                moment: {
                  match: { goalsAgainst: 1, goalsFor: 2, home: true, opponent: 'Testclub' },
                  note: '10 april 2004 · eerste doelpunt',
                },
                season: '2003/04',
              },
            ],
            years: '2003–2004',
          },
        ]}
      />,
    )
    const moment = container.querySelector('.hf-career-moment')

    expect(moment?.querySelector('a')).toBeNull()
    expect(moment?.textContent).toContain('Testclub thuis 2–1')
  })

  it('puts the gap under its period, also when the oldest period is on top', () => {
    const { container } = render(
      <CareerTimeline
        level={2}
        periods={[
          { gap: '2004/05: niet in de selectie', seasons: [{ href: '#a', season: '2003/04' }], years: '2003–2004' },
          { seasons: [{ href: '#b', season: '2005/06' }], years: '2005–2006' },
        ]}
      />,
    )
    const text = container.textContent ?? ''

    expect(text.indexOf('2003/04')).toBeLessThan(text.indexOf('niet in de selectie'))
    expect(text.indexOf('niet in de selectie')).toBeLessThan(text.indexOf('2005–2006'))
  })

  it('writes no decoration in the markup, so a screen reader reads only the list', () => {
    const { container } = render(<CareerTimeline level={2} periods={periods} />)

    expect(container.querySelectorAll('svg, img, [role="presentation"]')).toHaveLength(0)
  })
})

describe('career-timeline.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'career-timeline.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

  it('draws the line, the rings and the gap in the colour of the text in forced colours', () => {
    expect(css).toMatch(
      /forced-colors: active[\s\S]*\.hf-career-season,\s*\.hf-career-season::before,\s*\.hf-career-gap \{\s*border-color: CanvasText;/u,
    )
  })
})

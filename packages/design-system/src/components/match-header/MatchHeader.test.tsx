import { screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { rulesOf } from '../../css-rules'
import { render } from '../../test-dots'
import { MatchHeader, type MatchHeaderProps } from './MatchHeader'

const props: MatchHeaderProps = {
  facts: [
    { label: 'Competitie', value: 'Eredivisie' },
    { label: 'Ronde', value: 'Speelronde 1' },
    { label: 'Stadion', value: 'Stadion Proeflaan' },
  ],
  goalsAgainst: 0,
  goalsFor: 6,
  home: true,
  opponent: 'Testdorp FC',
}

const names = (container: HTMLElement) =>
  [...container.querySelectorAll('.hf-match-header-name')].map((name) => name.textContent)

/** What the eye reads of an element: the text without what is for a screen reader only. */
const seen = (element: Element) => {
  const copy = element.cloneNode(true) as Element

  copy.querySelectorAll('.hf-visually-hidden').forEach((part) => part.remove())

  return copy.textContent
}

/** What a screen reader reads of an element: the text without what is hidden from it. */
const heard = (element: Element) => {
  const copy = element.cloneNode(true) as Element

  copy.querySelectorAll('[aria-hidden]').forEach((part) => part.remove())

  return copy.textContent
}

const text = (container: HTMLElement, selector: string) => container.querySelector(selector)?.textContent

describe('MatchHeader', () => {
  it('names the home club first and gives the first number to it', () => {
    const { container } = render(<MatchHeader {...props} />)

    expect(names(container)).toEqual(['sc Heerenveen', 'Testdorp FC'])
    expect(text(container, '.hf-match-header-result')).toBe('6–0')
  })

  it('puts the opponent first and turns the result around for a match away', () => {
    const { container } = render(<MatchHeader {...props} home={false} />)

    expect(names(container)).toEqual(['Testdorp FC', 'sc Heerenveen'])
    expect(text(container, '.hf-match-header-result')).toBe('0–6')
  })

  it('writes the result in words for a screen reader and hides the figures from it', () => {
    const { container } = render(<MatchHeader {...props} />)

    expect(text(container, '.hf-visually-hidden')).toBe('Eindstand: 6 tegen 0')
    expect(container.querySelector('.hf-match-header-result')?.getAttribute('aria-hidden')).toBe('true')
    expect(
      [...container.querySelectorAll('.hf-match-header-goals')].map((goals) => goals.getAttribute('aria-hidden')),
    ).toEqual(['true', 'true'])
  })

  it('writes a scorer without a minute as the name alone, also for a screen reader', () => {
    const { container } = render(
      <MatchHeader
        {...props}
        goalsAgainst={1}
        goalsFor={1}
        scorersAgainst={[{ minute: null, player: 'Dummydijk' }]}
        scorersFor={[{ minute: null, ownGoal: true, player: 'Demo' }]}
      />,
    )
    const scorers = [...container.querySelectorAll('.hf-match-header-scorer')]

    expect(scorers.map((scorer) => seen(scorer))).toEqual(['Demo e.d.', 'Dummydijk'])
    expect(scorers.map((scorer) => heard(scorer))).toEqual(['Demo, eigen doelpunt', 'Dummydijk'])
  })

  it('links the name of the opponent, at home and away, and never our own', () => {
    for (const home of [true, false]) {
      const { container, unmount } = render(
        <MatchHeader {...props} home={home} opponentHref="/tegenstanders/testdorp-fc" />,
      )

      expect([...container.querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href')])).toEqual(
        [['Testdorp FC', '/tegenstanders/testdorp-fc']],
      )
      expect(names(container)).toContain('sc Heerenveen')
      unmount()
    }
  })

  it('keeps the name of an opponent without a page plain text', () => {
    expect(render(<MatchHeader {...props} />).container.querySelector('a')).toBeNull()
  })

  it('shows the goals of each club beside its name, for a narrow place', () => {
    const { container } = render(<MatchHeader {...props} />)

    expect([...container.querySelectorAll('.hf-match-header-goals')].map((goals) => goals.textContent)).toEqual([
      '6',
      '0',
    ])
  })

  it('says the outcome in a pill with a word, and gives the result its colour', () => {
    const outcome = (extra: Partial<MatchHeaderProps>) => {
      const { container } = render(<MatchHeader {...props} {...extra} />)

      return [
        text(container, '.hf-match-header-outcome'),
        container.querySelector('.hf-match-header-result')?.className,
      ]
    }

    expect(outcome({})).toEqual(['Gewonnen', expect.stringContaining('hf-match-win')])
    expect(outcome({ goalsAgainst: 3, goalsFor: 0 })).toEqual(['Verloren', expect.stringContaining('hf-match-loss')])
    expect(outcome({ goalsAgainst: 1, goalsFor: 1 })).toEqual(['Gelijkspel', expect.stringContaining('hf-match-draw')])
    expect(outcome({ goalsAgainst: 0, goalsFor: 2, home: false })).toEqual([
      'Gewonnen',
      expect.stringContaining('hf-match-win'),
    ])
  })

  it('says nothing about extra time for a match of 90 minutes', () => {
    expect(render(<MatchHeader {...props} />).container.querySelector('.hf-match-header-how')).toBeNull()
  })

  it('says in words that there was extra time, with the score after 90 minutes', () => {
    const { container } = render(
      <MatchHeader {...props} afterNinetyAgainst={1} afterNinetyFor={1} extraTime goalsAgainst={0} goalsFor={2} />,
    )

    expect(text(container, '.hf-match-header-how')).toBe('Na verlenging (na 90 minuten 1–1)')
  })

  it('says the shoot-out first and the score after extra time between brackets', () => {
    const { container } = render(
      <MatchHeader
        {...props}
        afterNinetyAgainst={1}
        afterNinetyFor={1}
        extraTime
        goalsAgainst={1}
        goalsFor={1}
        penaltiesAgainst={4}
        penaltiesFor={5}
      />,
    )

    expect(text(container, '.hf-match-header-how')).toBe('Na strafschoppen 5–4 (na verlenging 1–1)')
    // The shoot-out decides a level score, so the pill follows it.
    expect(text(container, '.hf-match-header-outcome')).toBe('Gewonnen')
    expect(container.querySelector('.hf-match-header-result')?.className).toContain('hf-match-win')
  })

  it('turns the shoot-out around too when we play away', () => {
    const { container } = render(
      <MatchHeader
        {...props}
        extraTime
        goalsAgainst={1}
        goalsFor={1}
        home={false}
        penaltiesAgainst={4}
        penaltiesFor={3}
      />,
    )

    expect(text(container, '.hf-match-header-how')).toBe('Na strafschoppen 4–3 (na verlenging 1–1)')
    expect(text(container, '.hf-match-header-outcome')).toBe('Verloren')
  })

  it('lists the scorers under each club in small letters, with the minute and the added time', () => {
    const { container } = render(
      <MatchHeader
        {...props}
        scorersAgainst={[{ minute: 80, player: 'Wiersma' }]}
        scorersFor={[
          { minute: 12, player: 'Hoekstra' },
          { minute: 45, player: 'Demo', stoppageMinutes: 2 },
        ]}
      />,
    )
    const lists = [...container.querySelectorAll('.hf-match-header-scorers')]

    expect(lists.map((list) => seen(list.querySelector('.hf-match-header-scorer')!))).toEqual([
      '12’\u00a0Hoekstra',
      '80’\u00a0Wiersma',
    ])
    expect([...lists[0]!.querySelectorAll('.hf-match-header-scorer')].map((part) => seen(part))).toEqual([
      '12’\u00a0Hoekstra',
      '45+2’\u00a0Demo',
    ])
    expect(heard(lists[0]!)).toBe('Doelpunten sc Heerenveen: minuut 12, Hoekstra;  minuut 45 plus 2, Demo')
  })

  it('puts a dot between two goals', () => {
    const { container } = render(
      <MatchHeader
        {...props}
        scorersFor={[
          { minute: 12, player: 'Hoekstra' },
          { minute: 58, player: 'Wiersma' },
        ]}
      />,
    )

    expect(seen(container.querySelector('.hf-match-header-scorers')!)).toContain('12’\u00a0Hoekstra · 58’\u00a0Wiersma')
  })

  it('gives a card with the head the medium step above and below it, on every screen', () => {
    const css = readFileSync(join(import.meta.dirname, 'match-header.css'), 'utf8')

    expect(css).toMatch(/\.hf-card:has\(> \.hf-match-header\) \{\s*--hf-card-padding-block: var\(--hf-space-m\);\s*\}/u)
  })

  it('gives the line above the clubs more room, and leaves the bar under the head to the flow', () => {
    const css = readFileSync(join(import.meta.dirname, 'match-header.css'), 'utf8')

    expect(css).toMatch(/\.hf-match-header-line \{[^}]*padding-block-end: var\(--hf-space-xs\);/u)
    expect(css).not.toContain('hf-match-score-bar')
  })

  it('gives each goal a line without a dot, and puts them beside each other where there is room', () => {
    const css = readFileSync(join(import.meta.dirname, 'match-header.css'), 'utf8')
    const wide = '@container hf-match-header (inline-size >= 40rem)'
    const displayOf = (selector: string, inWide: boolean) =>
      rulesOf(css)
        .filter((rule) => rule.selector.split(/,\s*/).includes(selector) && rule.declaration.startsWith('display:'))
        .filter((rule) => !rule.conditions.includes('@layer hf.print'))
        .filter((rule) => rule.conditions.includes(wide) === inWide)
        .map((rule) => rule.declaration)

    expect(displayOf('.hf-match-header-goal', false)).toEqual(['display: block'])
    expect(displayOf('.hf-match-header-separator', false)).toEqual(['display: none'])
    expect(displayOf('.hf-match-header-goal', true)).toEqual(['display: inline'])
    expect(displayOf('.hf-match-header-separator', true)).toEqual(['display: inline'])
  })

  it('lets the goals go under the name of a club, so a word of the name does not break', () => {
    const rules = rulesOf(readFileSync(join(import.meta.dirname, 'match-header.css'), 'utf8'))
    const declarationsOf = (selector: string) =>
      rules.filter((rule) => rule.selector === selector).map((rule) => rule.declaration)

    expect(declarationsOf('.hf-match-header-club')).toEqual(
      expect.arrayContaining(['display: flex', 'flex-wrap: wrap']),
    )
    // Without a smallest size of its own the name is never narrower than its longest word.
    expect(declarationsOf('.hf-match-header-name')).toContain('flex: 1 1 0')
    expect(declarationsOf('.hf-match-header-name').join()).not.toContain('min-inline-size')
    expect(declarationsOf('.hf-match-header-scorers')).toContain('flex-basis: 100%')
    // On a narrow place neither is wider than its club, also with a word that fits nowhere.
    expect(declarationsOf('.hf-match-header-name')).toContain('max-inline-size: 100%')
    expect(declarationsOf('.hf-match-header-scorers')).toContain('min-inline-size: 0')
    // Goals that go under the name stay at the end of the line, under those of the other club.
    expect(declarationsOf('.hf-match-header-goals')).toContain('margin-inline-start: auto')
  })

  it('writes "str." and "e.d." as abbreviations, and in full for a screen reader', () => {
    const { container } = render(
      <MatchHeader
        {...props}
        scorersFor={[
          { minute: 58, penalty: true, player: 'Wiersma' },
          { minute: 70, ownGoal: true, player: 'Proefveld' },
        ]}
      />,
    )
    const list = container.querySelector('.hf-match-header-scorers')!

    expect(seen(list)).toContain('58’\u00a0Wiersma str.')
    expect(seen(list)).toContain('70’\u00a0Proefveld e.d.')
    expect([...list.querySelectorAll('abbr')].map((abbr) => abbr.getAttribute('title'))).toEqual([
      'strafschop',
      'eigen doelpunt',
    ])
    expect(heard(list)).toContain('minuut 58, Wiersma, strafschop')
    expect(heard(list)).toContain('minuut 70, Proefveld, eigen doelpunt')
    expect(list.textContent).toContain('Doelpunten sc Heerenveen: ')
  })

  it('makes the name of a scorer with a page a link, and leaves the minute and the marks outside it', () => {
    render(
      <MatchHeader
        {...props}
        scorersFor={[
          { href: '/spelers/wiersma', minute: 58, penalty: true, player: 'Wiersma' },
          { minute: 70, player: 'Proefveld' },
        ]}
      />,
    )

    const link = screen.getByRole('link', { name: 'Wiersma' })

    expect(link.getAttribute('href')).toBe('/spelers/wiersma')
    expect(link.textContent).toBe('Wiersma')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('shows no line of scorers for a club without goals or without a list', () => {
    const { container } = render(<MatchHeader {...props} scorersFor={[]} />)

    expect(container.querySelector('.hf-match-header-scorers')).toBeNull()
  })

  it('lists the facts as terms and values, in the order given, with the round as a fact of its own', () => {
    const { container } = render(<MatchHeader {...props} />)

    expect([...container.querySelectorAll('dt')].map((term) => term.textContent)).toEqual([
      'Competitie',
      'Ronde',
      'Stadion',
    ])
    expect([...container.querySelectorAll('dd')].map((value) => value.textContent)).toEqual([
      'Eredivisie',
      'Speelronde 1',
      'Stadion Proeflaan',
    ])
  })
})

describe('MatchHeader for a match without a result', () => {
  it('writes the line with the day and the competition before the clubs', () => {
    const { container } = render(<MatchHeader {...props} meta="za 12 dec 2026 · Eredivisie, speelronde 16" />)
    const line = container.querySelector('.hf-match-header-line')

    expect(line?.textContent).toBe('za 12 dec 2026 · Eredivisie, speelronde 16')
    expect(line?.className).toContain('hf-meta')
    // A screen reader reads in the order of the document, so the line comes first.
    expect(container.querySelector('.hf-match-header')?.firstElementChild).toBe(line)
  })

  it('has no line and no list of facts when it is given neither, nor an empty one', () => {
    const { container, rerender } = render(<MatchHeader {...props} facts={undefined} />)

    expect(container.querySelector('.hf-match-header-line')).toBeNull()
    expect(container.querySelector('dl')).toBeNull()
    expect(container.querySelector('.hf-match-header')?.children).toHaveLength(1)

    rerender(<MatchHeader {...props} facts={[]} />)

    expect(container.querySelector('dl')).toBeNull()
  })

  it('says "Live" in the pill and "Tussenstand" for a screen reader, with no outcome and no colour of one', () => {
    const { container } = render(<MatchHeader {...props} goalsAgainst={1} goalsFor={2} phase="live" />)

    expect(text(container, '.hf-match-header-outcome')).toBe('Live')
    expect(container.querySelector('.hf-match-header-outcome')?.classList.contains('hf-match-header-live')).toBe(true)
    expect(text(container, '.hf-match-header-result')).toBe('2–1')
    expect(container.textContent).toContain('Tussenstand: 2 tegen 1')
    expect(container.textContent).not.toContain('Eindstand')
    expect(container.textContent).not.toMatch(/Gewonnen|Verloren|Gelijkspel/u)
    expect(container.querySelector('.hf-match-win, .hf-match-loss, .hf-match-draw')).toBeNull()
  })

  it('keeps the pill of a match that was played as it was, with the outcome in words', () => {
    const { container } = render(<MatchHeader {...props} />)

    expect(text(container, '.hf-match-header-outcome')).toBe('Gewonnen')
    expect(container.textContent).toContain('Eindstand: 6 tegen 0')
    expect(container.querySelector('.hf-match-header-live')).toBeNull()
  })

  it('shows dashes and "Nog niet begonnen" for a match before its kick-off, with no stand to read', () => {
    const { container } = render(<MatchHeader {...props} phase="upcoming" />)

    expect(text(container, '.hf-match-header-outcome')).toBe('Nog niet begonnen')
    expect(text(container, '.hf-match-header-result')).toBe('–')
    expect([...container.querySelectorAll('.hf-match-header-goals')].map((goals) => goals.textContent)).toEqual([
      '–',
      '–',
    ])
    expect(container.textContent).not.toMatch(/Tussenstand|Eindstand/u)
  })

  it('says in hidden words that a match that has not begun was not played, and may change the pill', () => {
    const { container } = render(<MatchHeader {...props} phase="upcoming" pill="Voorbeschouwing" />)

    expect(text(container, '.hf-match-header-outcome')).toBe('Voorbeschouwing')
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toMatch(/^Nog niet gespeeld: .+ tegen .+$/u)
  })

  it('does not write extra time or a shoot-out into a match that is being played', () => {
    const { container } = render(
      <MatchHeader {...props} extraTime penaltiesAgainst={3} penaltiesFor={4} phase="live" />,
    )

    expect(container.querySelector('.hf-match-header-how')).toBeNull()
  })
})

import { render as renderPlain, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { Match, type MatchProps } from './Match'

const played: MatchProps = {
  competition: 'Eredivisie',
  dateTime: '2026-10-11',
  goalsAgainst: 0,
  goalsFor: 2,
  home: true,
  opponent: 'Testdorp FC',
  round: 'Speelronde 9',
  stadium: 'Stadion Proeflaan',
  status: 'played',
  time: 'zo 11 okt',
}

const scheduled: MatchProps = {
  competition: 'Eredivisie',
  dateTime: '2026-11-01T13:30:00Z',
  home: false,
  opponent: 'Voorbeeld United',
  round: 'Speelronde 12',
  stadium: 'Voorbeeldpark',
  status: 'scheduled',
  time: 'zo 1 nov 14:30',
}

const textOf = (container: HTMLElement) => container.textContent.replace(/\s+/gu, ' ').trim()

/** The lines of the match in the order of the source, by their class. */
const lines = (container: HTMLElement) =>
  [...container.firstElementChild!.children].map((line) => /hf-match-[a-z]+/u.exec(line.className)?.[0])

describe('Match', () => {
  it('writes the competition and the round above the clubs, and the day, the stadium and the referee under them for a match without a result', () => {
    const { container } = render(<Match {...scheduled} referee="Jan Voorbeeld" />)

    expect(container.querySelector('.hf-match-when')?.textContent).toBe('Eredivisie · Speelronde 12')
    expect(container.querySelector('.hf-match-clubs')?.textContent).toBe('Voorbeeld United –tegen sc Heerenveen')
    expect(container.querySelector('.hf-match-where')?.textContent).toBe(
      'zo 1 nov 14:30 · Voorbeeldpark · Jan Voorbeeld',
    )
  })

  describe('with the details below', () => {
    it('has the clubs first, then the small lines, the competition with the round and the day, and the stadium', () => {
      const { container } = render(<Match {...played} detailsBelow extra="minuut 8" />)

      expect(lines(container)).toEqual(['hf-match-clubs', 'hf-match-extra', 'hf-match-when', 'hf-match-where'])
      expect(container.querySelector('.hf-match-when')?.textContent).toBe('Eredivisie · Speelronde 9 · zo 11 okt')
    })

    it('keeps the day with the stadium for a match without a result', () => {
      const { container } = render(<Match {...scheduled} detailsBelow />)

      expect(lines(container)).toEqual(['hf-match-clubs', 'hf-match-when', 'hf-match-where'])
      expect(container.querySelector('.hf-match-when')?.textContent).toBe('Eredivisie · Speelronde 12')
      expect(container.querySelector('.hf-match-where')?.textContent).toBe('zo 1 nov 14:30 · Voorbeeldpark')
    })
  })

  describe('a goal without a minute', () => {
    const goals = [
      { minute: 12, ours: true, player: 'Proefman' },
      { minute: null, ours: false, player: 'Teststraat' },
    ]

    it('has the player with "?’" for the minute, held by a non-breaking space, and no 0', () => {
      const { container } = render(<Match {...played} goals={goals} goalsAgainst={1} />)

      expect(container.querySelector('.hf-match-goals')?.textContent).toContain('?’minuut onbekend, \u00a0Teststraat')
      expect(container.querySelector('.hf-match-goals')?.textContent).not.toMatch(/0’|null/u)
    })

    it('hides "?’" from a screen reader, which hears that the minute is unknown', () => {
      const { container } = render(<Match {...played} goals={goals} goalsAgainst={1} />)
      const [first, second] = container.querySelectorAll('.hf-match-goal')

      expect(first!.querySelector('.hf-visually-hidden')?.textContent).toContain('minuut 12')
      expect(second!.querySelector('[aria-hidden="true"]')?.textContent).toBe('?’')
      expect(second!.querySelector('.hf-match-goal-theirs .hf-visually-hidden')?.textContent).toBe('minuut onbekend, ')
    })
  })

  describe('with a competition', () => {
    it('has the competition, the round and the day first, then the clubs, the scorers, and the stadium', () => {
      const { container } = render(<Match {...played} goals={[{ minute: 12, ours: true, player: 'Proefman' }]} />)

      expect(lines(container)).toEqual(['hf-match-when', 'hf-match-clubs', 'hf-match-goals', 'hf-match-where'])
      expect(container.querySelector('.hf-match-when')?.textContent).toBe('Eredivisie · Speelronde 9 · zo 11 okt')
      expect(container.querySelector('.hf-match-where')?.textContent).toBe('Stadion Proeflaan')
    })

    it('has "Gegevens nog niet beschikbaar" and the note after the stadium', () => {
      const { container } = render(<Match {...scheduled} note="Een woord erbij." resultMissing />)

      expect(lines(container)).toEqual([
        'hf-match-when',
        'hf-match-clubs',
        'hf-match-where',
        'hf-match-missing',
        'hf-match-note',
      ])
    })

    it('has "Uitgesteld" first under the clubs for a postponed match, before the stadium', () => {
      const { container } = render(
        <Match
          competition="Eredivisie"
          home
          opponent="Demo Boys"
          round="Speelronde 5"
          stadium="Stadion Proeflaan"
          status="postponed"
        />,
      )

      expect(container.querySelector('.hf-match-when')?.textContent).toBe('Eredivisie · Speelronde 5')
      expect(container.querySelector('.hf-match-where')?.textContent).toBe('Uitgesteld · Stadion Proeflaan')
    })

    it('writes the day as given, with the year of a result from another year', () => {
      const { container } = render(<Match {...played} dateTime="2024-08-11" time="zo 11 aug 2024" />)

      expect(container.querySelector('.hf-match-when')?.textContent).toBe('Eredivisie · Speelronde 9 · zo 11 aug 2024')
      expect(container.querySelector('time')?.getAttribute('datetime')).toBe('2024-08-11')
    })
  })

  describe('without a competition', () => {
    const round = { ...played, competition: undefined, round: 'Speelronde 1', stadium: undefined } as const

    it('has the round and the day, then the clubs and the scorers, and no line under them', () => {
      const { container } = render(
        <Match
          {...round}
          dateTime="2024-08-11"
          goals={[{ minute: 12, ours: true, player: 'Proefman' }]}
          time="zo 11 aug 2024"
        />,
      )

      expect(lines(container)).toEqual(['hf-match-when', 'hf-match-clubs', 'hf-match-goals'])
      expect(container.querySelector('.hf-match-when')?.textContent).toBe('Speelronde 1 · zo 11 aug 2024')
    })

    it('puts "Uitgesteld" alone in the line under the clubs, with only the round above them', () => {
      const { container } = render(<Match home opponent="Demo Boys" round="Speelronde 5" status="postponed" />)

      expect(container.querySelector('.hf-match-when')?.textContent).toBe('Speelronde 5')
      expect(container.querySelector('.hf-match-where')?.textContent).toBe('Uitgesteld')
    })

    it('keeps "Gegevens nog niet beschikbaar" and the note as the last lines', () => {
      const { container } = render(
        <Match {...scheduled} competition={undefined} note="Een woord erbij." resultMissing stadium={undefined} />,
      )

      expect(lines(container)).toEqual([
        'hf-match-when',
        'hf-match-clubs',
        'hf-match-where',
        'hf-match-missing',
        'hf-match-note',
      ])
    })
  })

  describe('the line under the clubs', () => {
    it('has the stadium and the referee in that order, also without a competition', () => {
      const { container } = render(<Match {...played} competition={undefined} referee="Jan Voorbeeld" />)

      expect(container.querySelector('.hf-match-where')?.textContent).toBe('Stadion Proeflaan · Jan Voorbeeld')
    })

    it('has only the stadium, or only the referee, when the other is not known', () => {
      const stadium = render(<Match {...played} referee={null} />)
      const referee = render(<Match {...played} referee="Jan Voorbeeld" stadium={null} />)

      expect(stadium.container.querySelector('.hf-match-where')?.textContent).toBe('Stadion Proeflaan')
      expect(referee.container.querySelector('.hf-match-where')?.textContent).toBe('Jan Voorbeeld')
    })

    it('has the stadium, the spectators and the referee in that order, with a Dutch number', () => {
      const { container } = render(<Match {...played} attendance={26100} referee="Jan Voorbeeld" />)

      expect(container.querySelector('.hf-match-where')?.textContent).toBe(
        'Stadion Proeflaan · 26.100 toeschouwers · Jan Voorbeeld',
      )
    })

    it('says "Zonder publiek" for 0, and shows nothing for an unknown number or a match not played', () => {
      const none = render(<Match {...played} attendance={0} />)
      const unknown = render(<Match {...played} attendance={null} />)
      const scheduledMatch = render(<Match {...scheduled} attendance={500} />)

      expect(none.container.querySelector('.hf-match-where')?.textContent).toBe('Stadion Proeflaan · Zonder publiek')
      expect(unknown.container.querySelector('.hf-match-where')?.textContent).toBe('Stadion Proeflaan')
      expect(scheduledMatch.container.textContent).not.toContain('toeschouwers')
    })

    it('is left out when neither is given', () => {
      const { container } = render(<Match {...played} referee="" stadium={undefined} />)

      expect(container.querySelector('.hf-match-where')).toBeNull()
    })

    it('comes after the scorers and the small lines, and before the missing data and the note', () => {
      const { container } = render(
        <Match
          {...scheduled}
          extra={<p>Vorige keer</p>}
          note="Een woord erbij."
          referee="Jan Voorbeeld"
          reportHref="/verslag"
          resultMissing
        />,
      )

      expect(lines(container)).toEqual([
        'hf-match-when',
        'hf-match-clubs',
        'hf-match-extra',
        'hf-match-where',
        'hf-match-missing',
        'hf-match-note',
      ])
    })

    it('keeps each part in one piece, so a long line breaks between the parts', () => {
      const { container } = render(<Match {...played} referee="Jan Voorbeeld" />)

      expect([...container.querySelectorAll('.hf-match-where .hf-match-part')].map((part) => part.textContent)).toEqual(
        ['Stadion Proeflaan', 'Jan Voorbeeld'],
      )
      expect([...container.querySelectorAll('.hf-match-when .hf-match-part')].map((part) => part.textContent)).toEqual([
        'Eredivisie',
        'Speelronde 9',
        'zo 11 okt',
      ])
    })
  })

  it('names the home club first, and says neither "Thuis" nor "Uit", also not to a screen reader', () => {
    const { container, rerender } = render(<Match {...played} home />)

    expect(container.querySelector('.hf-match-clubs')?.firstElementChild?.textContent).toBe('sc Heerenveen')
    expect(textOf(container)).not.toMatch(/Thuis|Uit(?!geste)/u)

    rerender(<Match {...played} goalsAgainst={0} goalsFor={2} home={false} />)

    expect(container.querySelector('.hf-match-clubs')?.firstElementChild?.textContent).toBe('Testdorp FC')
    expect(textOf(container)).not.toMatch(/Thuis|Uit(?!geste)/u)
  })

  it('is heard as the two clubs with the result between them, the home club first', () => {
    const { container, rerender } = render(<Match {...played} />)
    /** What a screen reader reads: the text without what is hidden from it. */
    const heard = () => {
      const copy = container.querySelector('.hf-match-clubs')?.cloneNode(true) as HTMLElement

      copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())

      return textOf(copy)
    }

    expect(heard()).toBe('sc Heerenveen 2 tegen 0 Testdorp FC')

    rerender(<Match {...played} goalsAgainst={2} goalsFor={0} home={false} />)

    expect(heard()).toBe('Testdorp FC 2 tegen 0 sc Heerenveen')
  })

  it('shows the result from the side of the home club, and a screen reader hears "tegen"', () => {
    const { container, rerender } = render(<Match {...played} />)
    const score = () => container.querySelector('.hf-match-score')

    expect(score()?.querySelector('[aria-hidden="true"]')?.textContent).toBe('2–0')
    expect(score()?.querySelector('.hf-visually-hidden')?.textContent).toBe('2 tegen 0')

    rerender(<Match {...played} goalsAgainst={3} goalsFor={1} home={false} />)

    expect(score()?.querySelector('[aria-hidden="true"]')?.textContent).toBe('3–1')
    expect(score()?.querySelector('.hf-visually-hidden')?.textContent).toBe('3 tegen 1')
  })

  it.each([
    { goalsAgainst: 0, goalsFor: 2, home: true, outcome: 'win', shown: '2–0' },
    { goalsAgainst: 2, goalsFor: 0, home: true, outcome: 'loss', shown: '0–2' },
    { goalsAgainst: 1, goalsFor: 1, home: true, outcome: 'draw', shown: '1–1' },
    { goalsAgainst: 0, goalsFor: 2, home: false, outcome: 'win', shown: '0–2' },
    { goalsAgainst: 2, goalsFor: 0, home: false, outcome: 'loss', shown: '2–0' },
    { goalsAgainst: 1, goalsFor: 1, home: false, outcome: 'draw', shown: '1–1' },
  ])('colours a $shown result for $outcome when home is $home', ({ goalsAgainst, goalsFor, home, outcome, shown }) => {
    const { container } = render(<Match {...played} goalsAgainst={goalsAgainst} goalsFor={goalsFor} home={home} />)
    const score = container.querySelector('.hf-match-score')

    // The outcome is for sc Heerenveen: it follows the goals of our club, not the home club's.
    expect(score?.className).toBe(`hf-match-score hf-match-${outcome}`)
    expect(score?.querySelector('[aria-hidden="true"]')?.textContent).toBe(shown)
  })

  it('gives a level cup tie the colour of a draw', () => {
    const { container } = render(
      <Match {...played} competition="KNVB Beker" goalsAgainst={2} goalsFor={2} round="Tweede ronde" />,
    )

    expect(container.querySelector('.hf-match-score')?.className).toBe('hf-match-score hf-match-draw')
  })

  it('adds no letter or word for the outcome, so a screen reader still hears only the goals', () => {
    const { container } = render(<Match {...played} />)
    const score = container.querySelector('.hf-match-score')

    expect(score?.textContent).toBe('2–02 tegen 0')
    expect(score?.hasAttribute('aria-label')).toBe(false)
  })

  it('gives a match that is not played no outcome', () => {
    const { container, rerender } = render(<Match {...scheduled} />)
    const cls = () => container.querySelector('.hf-match-score')?.className

    expect(cls()).toBe('hf-match-score hf-match-versus')

    rerender(<Match competition="Eredivisie" home opponent="Demo Boys" round="Speelronde 5" status="postponed" />)

    expect(cls()).toBe('hf-match-score hf-match-versus')
  })

  describe('extra time and a shoot-out', () => {
    const cup = { ...played, competition: 'KNVB Beker', goalsAgainst: 1, goalsFor: 1, round: 'Tweede ronde' } as const
    const label = (container: HTMLElement) => container.querySelector('.hf-match-when')
    const score = (container: HTMLElement) => container.querySelector('.hf-match-score')
    const seen = (container: HTMLElement) => score(container)?.querySelector('[aria-hidden="true"]')
    const heard = (container: HTMLElement) => score(container)?.querySelector('.hf-visually-hidden')?.textContent

    it('says "n.v." right after the result, with the full words in the title and for a screen reader', () => {
      const { container } = render(<Match {...cup} extraTime goalsFor={2} />)

      expect(seen(container)?.textContent).toBe('2–1 n.v.')
      expect(seen(container)?.querySelector('abbr')?.getAttribute('title')).toBe('Na verlenging')
      expect(heard(container)).toBe('2 tegen 1, na verlenging')
    })

    it('says "n.s." and the shoot-out right after the result, in the order of the clubs', () => {
      const { container, rerender } = render(<Match {...cup} extraTime penaltiesAgainst={3} penaltiesFor={4} />)

      expect(seen(container)?.textContent).toBe('1–1 (4–3 n.s.)')
      expect(seen(container)?.querySelector('abbr')?.getAttribute('title')).toBe('Na strafschoppen')
      expect(heard(container)).toBe('1 tegen 1, na strafschoppen 4 tegen 3')

      rerender(<Match {...cup} extraTime home={false} penaltiesAgainst={3} penaltiesFor={4} />)

      expect(seen(container)?.textContent).toBe('1–1 (3–4 n.s.)')
      expect(heard(container)).toBe('1 tegen 1, na strafschoppen 3 tegen 4')
    })

    it('says only "n.s." after a shoot-out, since a shoot-out comes after extra time', () => {
      const { container } = render(<Match {...cup} extraTime penaltiesAgainst={3} penaltiesFor={4} />)

      expect(seen(container)?.textContent).not.toContain('n.v.')
    })

    it('puts the score after 90 minutes in brackets after "n.v.", in the order of the clubs', () => {
      const { container } = render(<Match {...cup} afterNinetyAgainst={1} afterNinetyFor={0} extraTime />)

      expect(seen(container)?.textContent).toBe('1–1 n.v.\u00a0(0–1)')
    })

    it('hears the whole sentence after the result, without brackets or abbreviations', () => {
      const { container } = render(<Match {...cup} afterNinetyAgainst={1} afterNinetyFor={1} extraTime goalsFor={2} />)

      expect(seen(container)?.textContent).toBe('2–1 n.v.\u00a0(1–1)')
      expect(seen(container)?.querySelector('abbr')?.getAttribute('title')).toBe('Na verlenging')
      expect(heard(container)).toBe('2 tegen 1, na verlenging; na 90 minuten 1 tegen 1')
    })

    it('turns the score after 90 minutes round when we play away', () => {
      const { container } = render(
        <Match
          {...cup}
          afterNinetyAgainst={2}
          afterNinetyFor={1}
          extraTime
          goalsAgainst={2}
          goalsFor={3}
          home={false}
        />,
      )

      expect(seen(container)?.textContent).toBe('2–3 n.v.\u00a0(2–1)')
      expect(heard(container)).toBe('2 tegen 3, na verlenging; na 90 minuten 2 tegen 1')
    })

    it('shows a score after 90 minutes that equals the result, since extra time can pass without a goal', () => {
      const { container } = render(
        <Match {...cup} afterNinetyAgainst={0} afterNinetyFor={0} extraTime goalsAgainst={0} goalsFor={0} />,
      )

      expect(seen(container)?.textContent).toBe('0–0 n.v.\u00a0(0–0)')
    })

    it('puts the shoot-out after the score after 90 minutes, and keeps the form of a shoot-out without it', () => {
      const { container, rerender } = render(
        <Match
          {...cup}
          afterNinetyAgainst={2}
          afterNinetyFor={2}
          extraTime
          goalsAgainst={3}
          goalsFor={3}
          penaltiesAgainst={3}
          penaltiesFor={5}
        />,
      )

      expect(seen(container)?.textContent).toBe('3–3 n.v.\u00a0(2–2), 5–3\u00a0n.s.')
      expect(heard(container)).toBe('3 tegen 3, na verlenging; na 90 minuten 2 tegen 2; na strafschoppen 5 tegen 3')
      expect(seen(container)?.querySelectorAll('abbr')).toHaveLength(2)
      expect(score(container)?.className).toBe('hf-match-score hf-match-win')

      rerender(<Match {...cup} extraTime penaltiesAgainst={3} penaltiesFor={5} />)

      expect(seen(container)?.textContent).toBe('1–1 (5–3 n.s.)')
      expect(heard(container)).toBe('1 tegen 1, na strafschoppen 5 tegen 3')
    })

    it('keeps the result whole and each part after it in one piece, so a line breaks only between them', () => {
      const parts = (container: HTMLElement) =>
        [...(seen(container)?.querySelectorAll('.hf-match-score-part') ?? [])].map((part) => part.textContent)
      const { container, rerender } = render(
        <Match
          {...cup}
          afterNinetyAgainst={2}
          afterNinetyFor={2}
          extraTime
          goalsAgainst={2}
          goalsFor={2}
          penaltiesAgainst={4}
          penaltiesFor={5}
        />,
      )

      expect(parts(container)).toEqual(['2–2', 'n.v.\u00a0(2–2),', '5–4\u00a0n.s.'])
      // The space between two parts is the only place the line may break.
      expect(seen(container)?.textContent).toBe('2–2 n.v.\u00a0(2–2), 5–4\u00a0n.s.')

      rerender(<Match {...cup} extraTime penaltiesAgainst={3} penaltiesFor={5} />)

      expect(parts(container)).toEqual(['1–1', '(5–3 n.s.)'])

      rerender(<Match {...cup} afterNinetyAgainst={1} afterNinetyFor={1} extraTime goalsFor={2} />)

      expect(parts(container)).toEqual(['2–1', 'n.v.\u00a0(1–1)'])
    })

    it('says only "n.v." when the score after 90 minutes is not known, as before', () => {
      const { container } = render(<Match {...cup} extraTime goalsFor={2} />)

      expect(seen(container)?.textContent).toBe('2–1 n.v.')
      expect(heard(container)).toBe('2 tegen 1, na verlenging')
    })

    it('leaves the colour to the result, whatever the score after 90 minutes was', () => {
      const { container } = render(<Match {...cup} afterNinetyAgainst={1} afterNinetyFor={1} extraTime goalsFor={2} />)

      expect(score(container)?.className).toBe('hf-match-score hf-match-win')
    })

    it('shows no score after 90 minutes for a match without extra time', () => {
      const { container } = render(<Match {...cup} afterNinetyAgainst={0} afterNinetyFor={0} />)

      expect(seen(container)?.textContent).toBe('1–1')
      expect(heard(container)).toBe('1 tegen 1')
    })

    it('needs both scores after 90 minutes, and has none for a match that is not played', () => {
      const half = (
        // @ts-expect-error A score after 90 minutes has two numbers.
        <Match
          afterNinetyFor={1}
          competition="KNVB Beker"
          dateTime="2026-11-01"
          extraTime
          goalsAgainst={1}
          goalsFor={2}
          home
          opponent="Testdorp FC"
          round="Tweede ronde"
          status="played"
          time="zo 1 nov"
        />
      )
      const early = (
        // @ts-expect-error A match that is not played has no score after 90 minutes.
        <Match
          afterNinetyAgainst={1}
          afterNinetyFor={1}
          competition="KNVB Beker"
          dateTime="2026-11-01"
          home
          opponent="Testdorp FC"
          round="Tweede ronde"
          status="scheduled"
          time="zo 1 nov"
        />
      )

      expect(half).toBeTruthy()
      expect(early).toBeTruthy()
    })

    it('does not pass the score after 90 minutes on to the element', () => {
      const { container } = render(<Match {...cup} afterNinetyAgainst={1} afterNinetyFor={1} extraTime goalsFor={2} />)

      expect(container.firstElementChild?.hasAttribute('afterninetyfor')).toBe(false)
    })

    it('keeps the first line to the competition, the round and the day, and adds nothing to a match without extra time', () => {
      const { container } = render(<Match {...cup} extraTime penaltiesAgainst={3} penaltiesFor={4} />)

      expect(label(container)?.textContent).toBe('KNVB Beker · Tweede ronde · zo 11 okt')

      const plain = render(<Match {...cup} />)

      expect(seen(plain.container)?.textContent).toBe('1–1')
      expect(plain.container.querySelector('abbr')).toBeNull()
      expect(heard(plain.container)).toBe('1 tegen 1')
    })

    it.each([
      { against: 3, for: 4, home: true, outcome: 'win' },
      { against: 5, for: 4, home: true, outcome: 'loss' },
      { against: 3, for: 4, home: false, outcome: 'win' },
      { against: 5, for: 4, home: false, outcome: 'loss' },
      { against: 4, for: 4, home: true, outcome: 'draw' },
    ])(
      'colours a level score by the shoot-out, $for to $against for sc Heerenveen at home $home, as a $outcome',
      ({ against, for: goals, home, outcome }) => {
        const { container } = render(
          <Match {...cup} extraTime home={home} penaltiesAgainst={against} penaltiesFor={goals} />,
        )

        expect(score(container)?.className).toBe(`hf-match-score hf-match-${outcome}`)
      },
    )

    it('colours a win after extra time by the score, and a level score without a shoot-out neutral', () => {
      const { container, rerender } = render(<Match {...cup} extraTime goalsAgainst={1} goalsFor={2} />)

      expect(score(container)?.className).toBe('hf-match-score hf-match-win')

      rerender(<Match {...cup} extraTime />)

      expect(score(container)?.className).toBe('hf-match-score hf-match-draw')
    })

    it('does not pass extra time or the shoot-out on to the element', () => {
      const { container } = render(<Match {...cup} extraTime penaltiesAgainst={3} penaltiesFor={4} />)

      expect(container.firstElementChild?.hasAttribute('extratime')).toBe(false)
      expect(container.firstElementChild?.hasAttribute('penaltiesfor')).toBe(false)
    })

    it('needs both scores of a shoot-out, and has none for a match that is not played', () => {
      const half = (
        // @ts-expect-error A shoot-out has two scores.
        <Match
          competition="KNVB Beker"
          dateTime="2026-11-01"
          extraTime
          goalsAgainst={1}
          goalsFor={1}
          home
          opponent="Testdorp FC"
          penaltiesFor={4}
          round="Tweede ronde"
          status="played"
          time="zo 1 nov"
        />
      )
      const early = (
        // @ts-expect-error A match that is not played has no extra time.
        <Match
          competition="KNVB Beker"
          dateTime="2026-11-01"
          extraTime
          home
          opponent="Testdorp FC"
          round="Tweede ronde"
          status="scheduled"
          time="zo 1 nov"
        />
      )

      expect(half).toBeTruthy()
      expect(early).toBeTruthy()
    })
  })

  it('shows a goalless draw as 0–0', () => {
    const { container } = render(<Match {...played} goalsAgainst={0} goalsFor={0} />)

    expect(container.querySelector('.hf-match-score [aria-hidden="true"]')?.textContent).toBe('0–0')
  })

  it('has a dash between the clubs of a match that is not played, and no result', () => {
    const { container } = render(<Match {...scheduled} />)

    expect(container.querySelector('.hf-match-score')?.className).toContain('hf-match-versus')
    expect(container.querySelector('.hf-match-score [aria-hidden="true"]')?.textContent).toBe('–')
  })

  it('puts the time in a time element with the machine value', () => {
    render(<Match {...scheduled} />)
    const time = screen.getByText('zo 1 nov 14:30')

    expect(time.tagName).toBe('TIME')
    expect(time.getAttribute('datetime')).toBe('2026-11-01T13:30:00Z')
  })

  it('writes a weekend as it is given, with the first day for machines', () => {
    render(<Match {...scheduled} dateTime="2027-02-12" time="weekend 12–14 februari" />)
    const time = screen.getByText('weekend 12–14 februari')

    expect(time.tagName).toBe('TIME')
    expect(time.getAttribute('datetime')).toBe('2027-02-12')
  })

  it('says "Uitgesteld" for a postponed match, without a time', () => {
    const { container } = render(
      <Match competition="Eredivisie" home opponent="Demo Boys" round="Speelronde 5" status="postponed" />,
    )

    expect(container.querySelector('.hf-match-postponed')?.textContent).toBe('Uitgesteld')
    expect(container.querySelector('time')).toBeNull()
    expect(container.querySelector('.hf-match-when')?.textContent).toBe('Eredivisie · Speelronde 5')
    expect(container.querySelector('.hf-match-where')?.textContent).toBe('Uitgesteld')
  })

  it('says "Geannuleerd" for a cancelled match where "Uitgesteld" would be, with no result and no missing data', () => {
    const { container } = render(
      <Match
        competition="Eredivisie"
        home={false}
        opponent="Willem II"
        round="Speelronde 27"
        stadium="Koning Willem II Stadion"
        status="cancelled"
      />,
    )

    expect(container.querySelector('.hf-match-cancelled')?.textContent).toBe('Geannuleerd')
    expect(container.querySelector('.hf-match-postponed')).toBeNull()
    expect(container.querySelector('time')).toBeNull()
    expect(container.querySelector('.hf-match-when')?.textContent).toBe('Eredivisie · Speelronde 27')
    expect(container.querySelector('.hf-match-where')?.textContent).toBe('Geannuleerd · Koning Willem II Stadion')
    expect(container.querySelector('.hf-match-missing')).toBeNull()
    expect(container.querySelector('.hf-match-goals')).toBeNull()
  })

  it('says "Uitslag onbekend" where the result would be, with the day and no score or dash', () => {
    const { container } = render(
      <Match
        competition="Eredivisie"
        dateTime="1992-03-08"
        home
        opponent="Willem II"
        round="Speelronde 27"
        status="result_unknown"
        time="zo 8 mrt 1992"
      />,
    )

    expect(container.querySelector('.hf-match-unknown')?.textContent).toContain('Uitslag onbekend')
    expect(container.querySelector('.hf-match-versus')).toBeNull()
    expect(container.querySelector('time')?.textContent).toBe('zo 8 mrt 1992')
    expect(container.querySelector('.hf-match-goals')).toBeNull()
    expect(container.textContent).not.toContain('–')
    expect(container.textContent).toContain('tegen Willem II')
    expect(container.textContent).toContain(', uitslag onbekend')
  })

  it('links a match without a result to its page, named "uitslag onbekend"', () => {
    const { container } = render(
      <Match
        dateTime="1992-03-08"
        home
        opponent="Willem II"
        reportHref="/wedstrijden/1991-92/1992-03-08-willem-ii"
        round="Speelronde 27"
        status="result_unknown"
        time="zo 8 mrt 1992"
      />,
    )

    expect(container.querySelector('a')?.getAttribute('href')).toBe('/wedstrijden/1991-92/1992-03-08-willem-ii')
    expect(container.querySelector('a')?.textContent).toMatch(/, uitslag onbekend$/u)
    expect(container.textContent).not.toContain('verslag')
  })

  it('names a cancelled match for a screen reader as the clubs, the round and "Geannuleerd"', () => {
    const { container } = render(<Match home opponent="Willem II" round="Speelronde 27" status="cancelled" />)

    expect(container.textContent).toBe('Speelronde 27sc Heerenveen –tegen Willem IIGeannuleerd')
  })

  describe('a match without a result', () => {
    it('says "Gegevens nog niet beschikbaar" as the last line and keeps the time and the dash', () => {
      const { container } = render(<Match {...scheduled} resultMissing />)

      expect(container.querySelector('.hf-match-missing')?.textContent).toBe('Gegevens nog niet beschikbaar')
      expect(container.querySelector('.hf-match-where + .hf-match-missing')).not.toBeNull()
      expect(container.querySelector('.hf-match-missing')?.nextElementSibling).toBeNull()
      expect(container.querySelector('time')?.textContent).toBe('zo 1 nov 14:30')
      expect(container.querySelector('.hf-match-versus')).not.toBeNull()
    })

    it('is plain text for a screen reader, in a paragraph with the other small lines', () => {
      const { container } = render(<Match {...scheduled} resultMissing />)
      const missing = container.querySelector('.hf-match-missing')

      expect(missing?.tagName).toBe('P')
      expect(missing?.getAttribute('aria-hidden')).toBeNull()
      expect(missing?.className).toMatch(/hf-meta/u)
    })

    it('says nothing without the property, and does not pass it on to the element', () => {
      const { container } = render(<Match {...scheduled} resultMissing={false} />)

      expect(container.querySelector('.hf-match-missing')).toBeNull()
      expect(container.firstElementChild?.hasAttribute('resultmissing')).toBe(false)
    })

    it('gives way to the result: a played match has no such line', () => {
      const { container } = render(<Match {...played} />)

      expect(container.querySelector('.hf-match-missing')).toBeNull()
      expect(textOf(container)).toContain('2–0')
    })
  })

  describe('a note', () => {
    const note = 'Gestaakt in minuut 82. Het restant is op 11 mei gespeeld in het Voorbeeldpark.'

    it('is the last line, plain text in the small text of the other lines', () => {
      const { container } = render(<Match {...played} note={note} />)
      const line = container.querySelector('.hf-match-note')

      expect(line?.textContent).toBe(note)
      expect(line?.tagName).toBe('P')
      expect(line?.className).toMatch(/hf-meta/u)
      expect(line?.getAttribute('aria-hidden')).toBeNull()
      expect(line?.nextElementSibling).toBeNull()
      expect(container.querySelector('.hf-match-where + .hf-match-note')).not.toBeNull()
    })

    it('comes after "Gegevens nog niet beschikbaar" when both are shown', () => {
      const { container } = render(<Match {...scheduled} note={note} resultMissing />)

      expect(container.querySelector('.hf-match-missing + .hf-match-note')?.textContent).toBe(note)
    })

    it('says nothing without a note, with an empty one or with null', () => {
      for (const none of [undefined, null, '']) {
        const { container, unmount } = render(<Match {...played} note={none} />)

        expect(container.querySelector('.hf-match-note')).toBeNull()
        unmount()
      }
    })

    it('shows the text as text, not as HTML, and does not pass it on to the element', () => {
      const { container } = render(<Match {...played} note={'<b>Gestaakt</b>'} />)

      expect(container.querySelector('.hf-match-note')?.textContent).toBe('<b>Gestaakt</b>')
      expect(container.querySelector('b')).toBeNull()
      expect(container.firstElementChild?.hasAttribute('note')).toBe(false)
    })
  })

  it('marks our own club, and only that club', () => {
    const { container } = render(<Match {...scheduled} />)

    expect(container.querySelectorAll('.hf-match-own')).toHaveLength(1)
    expect(container.querySelector('.hf-match-own')?.textContent).toBe('sc Heerenveen')
  })

  it('has no link and no image: a match has no page of its own and no club badge', () => {
    const { container } = render(<Match {...played} />)

    expect(screen.queryAllByRole('link')).toHaveLength(0)
    expect(container.querySelector('img, svg, picture')).toBeNull()
  })

  it('shows names as text, not as HTML', () => {
    // A string in braces: JSX would turn the &amp; in an attribute into a & itself.
    const { container } = render(<Match {...scheduled} opponent={'<b>FC</b> &amp; Co'} stadium="<i>Park</i>" />)

    expect(textOf(container)).toContain('<b>FC</b> &amp; Co')
    expect(container.querySelector('b, i')).toBeNull()
  })

  it('hides the dots between the parts from a screen reader, and keeps the spaces around them', () => {
    const { container } = render(<Match {...scheduled} />)

    expect([...container.querySelectorAll('[aria-hidden="true"]')].map((dot) => dot.textContent)).toEqual([
      '·',
      '–',
      '·',
    ])
    expect(container.querySelector('.hf-match-when')?.innerHTML).toContain(
      'Eredivisie</span><span class="hf-dot"> <span aria-hidden="true">·</span> </span><span class="hf-match-part">Speelronde',
    )
  })

  it('hides the dots of the form without a competition too, and keeps the spaces around them', () => {
    const { container } = render(<Match {...scheduled} competition={undefined} />)

    expect([...container.querySelectorAll('[aria-hidden="true"]')].map((dot) => dot.textContent)).toEqual(['–', '·'])
    expect(container.querySelector('.hf-match-where')?.innerHTML).toContain(
      '</time></span><span class="hf-dot"> <span aria-hidden="true">·</span> </span><span class="hf-match-part">Voorbeeldpark',
    )
  })

  it('is a div, passes other props on and adds its own class to a given one', () => {
    const { container } = render(<Match {...scheduled} className="extra" id="een" />)

    expect(container.firstElementChild?.tagName).toBe('DIV')
    expect(container.firstElementChild?.className).toBe('hf-match extra')
    expect(container.firstElementChild?.id).toBe('een')
  })

  it('needs the goals of a played match and has none for another', () => {
    const base = { competition: 'Eredivisie', home: true, opponent: 'Testdorp FC', round: 'Speelronde 9' }
    const when = { dateTime: '2026-10-11', time: 'zo 11 okt' }
    // @ts-expect-error A played match without a result is no match.
    const withoutGoals = <Match {...base} {...when} status="played" />
    // @ts-expect-error A match that is not played has no result.
    const withGoals = <Match {...base} {...when} goalsAgainst={0} goalsFor={1} status="scheduled" />

    expect(withoutGoals).toBeTruthy()
    expect(withGoals).toBeTruthy()
  })
})

describe('the scorers', () => {
  const away = { ...played, goalsAgainst: 1, goalsFor: 2, home: false, opponent: 'FC Twente' } as const
  const goals = [
    { minute: 34, ours: true, player: 'Trenskow' },
    { minute: 45, ours: true, player: 'Vente', stoppageMinutes: 1 },
    { minute: 80, ours: false, player: 'Vennegoor of Hesselink' },
  ]

  /** What a sighted visitor reads: the text without the words for a screen reader. */
  const seen = (element: Element | null) => {
    const copy = element?.cloneNode(true) as HTMLElement

    copy.querySelectorAll('.hf-visually-hidden').forEach((hidden) => hidden.remove())

    return textOf(copy)
  }
  /** What a screen reader reads: the text without what is hidden from it. */
  const heard = (element: Element | null) => {
    const copy = element?.cloneNode(true) as HTMLElement

    copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())

    return textOf(copy)
  }

  it('shows one line under the clubs, in the order given, without the name of a club', () => {
    const { container } = render(<Match {...away} goals={goals} />)
    const line = container.querySelector('.hf-match-goals')

    expect(container.querySelectorAll('.hf-match-goals')).toHaveLength(1)
    expect(seen(line)).toBe('34’ Trenskow · 45+1’ Vente · 80’ Vennegoor of Hesselink')
    expect(line?.previousElementSibling?.className).toBe('hf-match-clubs')
    expect(line?.nextElementSibling?.className).toContain('hf-match-where')
  })

  it('keeps the minute with the name by a space that does not break', () => {
    const { container } = render(<Match {...away} goals={goals} />)

    expect(container.querySelector('.hf-match-goal')?.textContent).toContain(' Trenskow')
  })

  it('gives the minute the colour of the club: green for sc Heerenveen, red for the opponent', () => {
    const { container } = render(<Match {...away} goals={goals} />)
    const minutes = [...container.querySelectorAll('.hf-match-goal > span:first-child')]

    expect(minutes.map((minute) => minute.className)).toEqual([
      'hf-match-goal-ours',
      'hf-match-goal-ours',
      'hf-match-goal-theirs',
    ])
  })

  it('has a screen reader hear each goal in full, with the club and without the apostrophe', () => {
    const { container } = render(<Match {...away} goals={goals} />)

    expect(heard(container.querySelector('.hf-match-goals'))).toBe(
      'minuut 34, Trenskow, sc Heerenveen; minuut 45 plus 1, Vente, sc Heerenveen; minuut 80, Vennegoor of Hesselink, FC Twente',
    )
  })

  it('puts a dot between two goals that goes with the line break, so no line begins or ends with one', () => {
    const { container } = renderPlain(
      <Match
        {...played}
        goals={[
          { minute: 41, ours: true, player: 'Piet Proefman' },
          { minute: 57, ours: true, player: 'Daan van Testma' },
        ]}
      />,
    )

    // The dot is drawn in a plain space, so there is no character that could stay behind.
    expect(container.querySelector('.hf-match-goals > .hf-dot')?.textContent).toBe(' ')
  })

  it('writes e.d. and pen. after the name, as abbreviations with the full words', () => {
    const { container } = render(
      <Match
        {...played}
        goals={[
          { minute: 7, ours: true, ownGoal: true, player: 'Klaverboer' },
          { minute: 23, ours: false, penalty: true, player: 'Chery' },
        ]}
      />,
    )
    const line = container.querySelector('.hf-match-goals')

    expect(seen(line)).toBe('7’ Klaverboer e.d. · 23’ Chery str.')
    expect(
      [...container.querySelectorAll('.hf-match-goals abbr')].map((abbr) => [
        abbr.textContent,
        abbr.getAttribute('title'),
      ]),
    ).toEqual([
      ['e.d.', 'Eigen doelpunt'],
      ['str.', 'Strafschop'],
    ])
    expect(heard(line)).toBe(
      'minuut 7, Klaverboer, eigen doelpunt, sc Heerenveen; minuut 23, Chery, strafschop, Testdorp FC',
    )
    expect(line?.innerHTML).not.toMatch(/pen\.|penalty/i)
  })

  it('shows two goals of one player as two', () => {
    const { container } = render(
      <Match
        {...played}
        goals={[
          { minute: 12, ours: true, player: 'Proefman' },
          { minute: 77, ours: true, player: 'Proefman' },
        ]}
      />,
    )

    expect(seen(container.querySelector('.hf-match-goals'))).toBe('12’ Proefman · 77’ Proefman')
  })

  it('shows a minute in extra time as it is', () => {
    const { container } = render(
      <Match {...played} extraTime goals={[{ minute: 105, ours: true, player: 'Proefman' }]} />,
    )

    expect(seen(container.querySelector('.hf-match-goals'))).toBe('105’ Proefman')
  })

  it.each([
    ['no goals given', undefined],
    ['an empty list', []],
  ])('shows no line for scorers with %s', (_name, none) => {
    const { container } = render(<Match {...played} goals={none} />)

    expect(container.querySelector('.hf-match-goals')).toBeNull()
  })

  it('shows names as text, not as HTML', () => {
    const { container } = render(
      <Match {...played} goals={[{ minute: 3, ours: true, player: '<b>Speler</b> &amp; Co' }]} />,
    )

    expect(seen(container.querySelector('.hf-match-goals'))).toBe('3’ <b>Speler</b> &amp; Co')
    expect(container.querySelector('.hf-match-goals b')).toBeNull()
  })

  it('has no link and no image in the line', () => {
    const { container } = render(<Match {...played} goals={goals} />)

    expect(container.querySelector('.hf-match-goals a, .hf-match-goals img')).toBeNull()
  })

  it('does not pass the goals on to the element', () => {
    const { container } = render(<Match {...played} goals={goals} />)

    expect(container.firstElementChild?.hasAttribute('goals')).toBe(false)
  })

  it('has scorers only for a played match', () => {
    // @ts-expect-error A match that is not played has no goals.
    const planned = <Match {...scheduled} goals={goals} />

    expect(planned).toBeTruthy()
  })
})

describe('Match with a page of its own', () => {
  it('makes the line with the two clubs and the result the link, named by what it shows and then where it goes', () => {
    const { container } = render(<Match {...played} reportHref="/wedstrijden/2026-27/2026-10-11-testdorp-fc" />)
    const link = container.querySelector('a')

    expect(link?.getAttribute('href')).toBe('/wedstrijden/2026-27/2026-10-11-testdorp-fc')
    expect(link?.className).toBe('hf-match-link')
    expect(link?.parentElement?.className).toBe('hf-match-clubs')
    expect(link?.textContent).toMatch(/^sc Heerenveen.*2–0.*2 tegen 0.*Testdorp FC, verslag, zo 11 okt$/)
    expect(link?.querySelector('.hf-match-score')?.className).toContain('hf-match-win')
    expect(link?.lastElementChild?.textContent).toBe(', verslag, zo 11 okt')
  })

  it('says "wedstrijd" and not "verslag" for a match without a report, and shows nothing more', () => {
    const { container } = render(<Match {...played} reportHref="#wedstrijd" withoutReport />)

    expect(container.querySelector('a')?.textContent).toMatch(/Testdorp FC, wedstrijd, zo 11 okt$/)
    expect(container.firstElementChild?.hasAttribute('withoutreport')).toBe(false)
  })

  it('names the clubs of a match away in the order they are announced', () => {
    const { container } = render(<Match {...played} home={false} reportHref="#verslag" />)

    expect(container.querySelector('a')?.textContent).toMatch(/^Testdorp FC.*sc Heerenveen, verslag, zo 11 okt$/)
  })

  it('tells two like results apart by the day at the end of the name (issue 2667)', () => {
    const { container } = render(
      <>
        <Match {...played} reportHref="#een" />
        <Match {...played} dateTime="2027-03-07T13:30:00Z" reportHref="#twee" time="zo 7 mrt" />
      </>,
    )
    const names = [...container.querySelectorAll('a')].map((link) => link.textContent)

    expect(names[0]).not.toBe(names[1])
    expect(names[1]).toMatch(/verslag, zo 7 mrt$/)
  })

  it('has no separate line with a link, and no class of one', () => {
    const { container } = render(<Match {...played} reportHref="#verslag" />)

    expect(container.querySelectorAll('a')).toHaveLength(1)
    expect(container.querySelector('.hf-match-report')).toBeNull()
    expect(container.textContent).not.toContain('Het verslag')
    expect(lines(container)).toEqual(['hf-match-when', 'hf-match-clubs', 'hf-match-where'])
  })

  it('keeps the lines under the clubs outside the link', () => {
    const scorers = [{ minute: 34, ours: true, player: 'Trenskow' }]
    const { container } = render(
      <Match {...played} goals={scorers} note="Gestaakt." reportHref="#verslag" stadium="Stadion Proeflaan" />,
    )

    expect(container.querySelector('a')?.textContent).not.toContain('Stadion Proeflaan')
    expect(container.querySelector('a')?.textContent).not.toContain('Gestaakt')
    expect(container.querySelector('a')?.closest('.hf-match-goals')).toBeNull()
  })

  it('has no link for a match without a page', () => {
    const { container } = render(<Match {...played} />)

    expect(container.querySelector('a')).toBeNull()
    expect(container.querySelector('.hf-match-clubs')?.textContent).toContain('Testdorp FC')
  })
})

describe('Match that is being played', () => {
  const live = { ...scheduled, live: true, reportHref: '/wedstrijden/2026-27/2026-11-01-voorbeeld-united' } as const

  it('is a link to its page whose name ends with "live verslag", with nothing more on the line', () => {
    const { container } = render(<Match {...live} />)
    const link = container.querySelector('a')

    expect(link?.getAttribute('href')).toBe('/wedstrijden/2026-27/2026-11-01-voorbeeld-united')
    expect(link?.textContent).toMatch(/^Voorbeeld United.*tegen.*sc Heerenveen, live verslag$/)
    expect(container.textContent).not.toMatch(/Live|Het verslag/)
  })

  it('has no result between the names, only the dash that is read as "tegen"', () => {
    const { container } = render(<Match {...live} />)

    expect(container.querySelector('.hf-match-score')?.textContent).toContain('–')
    expect(container.querySelector('.hf-match-score')?.textContent).toContain('tegen')
    expect(container.querySelector('.hf-match-score')?.className).toContain('hf-match-versus')
  })

  it('does not say that the data is not available, also when the result is missing', () => {
    const { container } = render(<Match {...live} resultMissing />)

    expect(container.textContent).not.toContain('Gegevens nog niet beschikbaar')
    expect(render(<Match {...scheduled} resultMissing />).container.textContent).toContain(
      'Gegevens nog niet beschikbaar',
    )
  })

  it('links a match before its kick-off that has a page, named as a report', () => {
    const { container } = render(<Match {...scheduled} reportHref="#opstelling" />)

    expect(container.querySelector('a')?.textContent).toMatch(/sc Heerenveen, verslag$/)
  })

  it('links the Voorbeschouwing of a match before its kick-off, named so for a screen reader', () => {
    const { container } = render(<Match {...scheduled} preview reportHref="#voorbeschouwing" />)

    expect(container.querySelector('a')?.textContent).toMatch(/^Voorbeeld United.*sc Heerenveen, voorbeschouwing$/)
    expect(container.textContent).not.toMatch(/Het verslag|Voorbeschouwing/)
  })

  describe('extra', () => {
    it('puts the small lines under the clubs and before the stadium', () => {
      const { container } = render(<Match {...scheduled} extra={<p>Vorige keer: 12 apr 2026, 2–1</p>} />)

      expect(lines(container)).toEqual(['hf-match-when', 'hf-match-clubs', 'hf-match-extra', 'hf-match-where'])
      expect(container.querySelector('.hf-match-extra-lines')?.textContent).toBe('Vorige keer: 12 apr 2026, 2–1')
    })

    it('adds no line without small lines', () => {
      const { container } = render(<Match {...scheduled} />)

      expect(container.querySelector('.hf-match-extra-lines')).toBeNull()
    })
  })
})

// @vitest-environment node
import { isValidElement, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { type MatchCard, matchCardAlt, matchCardElement, type MatchCardGoal } from './match-share-card'
import { shareCardVersion } from './share-card'
import { drawShareCard } from './share-card-draw'

// Made-up clubs, players and matches.
const goal = (
  scorer: string,
  minute: null | number,
  ours = true,
  over: Partial<MatchCardGoal> = {},
): MatchCardGoal => ({
  minute,
  ours,
  ownGoal: false,
  penalty: false,
  scorer,
  stoppageMinutes: null,
  ...over,
})

const head = {
  competition: 'Eredivisie',
  day: 'wo 24 okt 2001',
  home: true,
  longDay: 'woensdag 24 oktober 2001',
  opponent: 'Voorbeeld United',
  round: undefined,
}

type Played = Extract<MatchCard['state'], { kind: 'played' }>

const played = (over: Partial<Played> = {}, card: Partial<MatchCard> = {}): MatchCard => ({
  ...head,
  ...card,
  state: {
    extraTime: false,
    goals: [],
    goalsAgainst: 0,
    goalsFor: 0,
    kind: 'played',
    penalties: null,
    ...over,
  },
})

/** A won match with scorers on both sides. */
const won = played({
  goals: [
    goal('Aalders', 45),
    goal('Proefman', 18, false),
    goal('Aalders', 77),
    goal('De Testman', 67),
    goal('De Testman', 84),
    goal('Voorbeeld', 72),
  ],
  goalsAgainst: 1,
  goalsFor: 5,
})

/** The texts of the elements below the frame, in order. */
function textsOf(node: ReactNode): string[] {
  if (Array.isArray(node)) {
    return node.flatMap(textsOf)
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return textsOf(node.props.children)
  }

  return typeof node === 'string' && node !== '' ? [node] : []
}

const texts = (card: MatchCard) => textsOf(matchCardElement(card)).slice(2)

const markup = (card: MatchCard) =>
  JSON.stringify(matchCardElement(card), (key, value: unknown) => (key.startsWith('_') ? undefined : value))

describe('the share image of a match', () => {
  it('has the clubs, the goals, the scorers and how the score ran', () => {
    expect(texts(won)).toEqual([
      'Eredivisie',
      'wo 24 okt 2001',
      'sc Heerenveen',
      '5',
      ...['Aalders', '45’ 77’', 'De Testman', '67’ 84’', 'Voorbeeld', '72’'],
      'Voorbeeld United',
      '1',
      ...['Proefman', '18’'],
      ...['0–0', '0–1', '1–1', '2–1', '3–1', '4–1', '5–1'],
    ])
    expect(matchCardAlt(won)).toBe(
      "sc Heerenveen 5–1 Voorbeeld United. Eredivisie, woensdag 24 oktober 2001. Doelpunten sc Heerenveen: Aalders 45' en 77', De Testman 67' en 84', Voorbeeld 72'. Voorbeeld United: Proefman 18'. Verloop: 0–0, 0–1, 1–1, 2–1, 3–1, 4–1, 5–1. sc.heerenveen.org",
    )
  })

  it('names the home club first away from home, with the winner in bold', () => {
    const away = played({ goals: [goal('Aalders', 12)], goalsFor: 1 }, { home: false })

    expect(texts(away).slice(2, 6)).toEqual(['Voorbeeld United', '0', 'sc Heerenveen', '1'])
    expect(matchCardAlt(away)).toMatch(/^Voorbeeld United 0–1 sc Heerenveen\./)
    expect(markup(away)).toContain('"fontWeight":700')
    expect(markup(away)).toContain('"fontWeight":400')
  })

  it('has the round, the extra time and the shoot-out, the home club first', () => {
    const card = played(
      { extraTime: true, goalsAgainst: 2, goalsFor: 2, penalties: { against: 5, for: 4 } },
      { competition: 'KNVB Beker', round: 'finale' },
    )

    expect(texts(card)).toEqual(
      expect.arrayContaining(['KNVB Beker, finale', 'na verlenging, strafschoppen 4–5', '(4)', '(5)']),
    )
    expect(matchCardAlt(card)).toBe(
      'sc Heerenveen 2–2 Voorbeeld United, na verlenging; Voorbeeld United won de strafschoppen met 4–5. KNVB Beker, finale, woensdag 24 oktober 2001. sc.heerenveen.org',
    )
  })

  it('has only the two rows with a result alone', () => {
    const card = played({ goalsAgainst: 2 })

    expect(texts(card)).toEqual(['Eredivisie', 'wo 24 okt 2001', 'sc Heerenveen', '0', 'Voorbeeld United', '2'])
    expect(matchCardAlt(card)).toBe(
      'sc Heerenveen 0–2 Voorbeeld United. Eredivisie, woensdag 24 oktober 2001. sc.heerenveen.org',
    )
  })

  it('has the scorers without a timeline without minutes or when the goals do not add up', () => {
    const noMinute = played({ goals: [goal('Aalders', null), goal('Aalders', null)], goalsFor: 2 })
    const short = played({ goals: [goal('Aalders', 12)], goalsFor: 2 })

    expect(texts(noMinute)).toEqual(expect.arrayContaining(['Aalders', '2×']))
    expect(matchCardAlt(noMinute)).toContain('Doelpunten sc Heerenveen: Aalders 2×. sc.heerenveen.org')
    expect(texts(short)).not.toContain('0–0')
    expect(matchCardAlt(short)).not.toContain('Verloop')
  })

  it('marks a penalty, an own goal and added time', () => {
    const card = played({
      goals: [
        goal('Aalders', 45, true, { penalty: true, stoppageMinutes: 2 }),
        goal('Proefman', 50, true, { ownGoal: true }),
      ],
      goalsFor: 2,
    })

    expect(texts(card)).toEqual(expect.arrayContaining(['45+2’ (pen.)', '50’ e.d.']))
    expect(matchCardAlt(card)).toContain("Aalders 45+2' (strafschop), Proefman 50' (eigen doelpunt)")
  })

  it('counts the goals of a scorer when a minute of one is unknown', () => {
    const card = played({
      goals: [goal('Aalders', 45, true, { penalty: true }), goal('Aalders', null)],
      goalsFor: 2,
    })

    expect(texts(card)).toEqual(expect.arrayContaining(['Aalders', '2× (1× pen.)']))
    expect(matchCardAlt(card)).toContain('Aalders 2× (1× strafschop).')
  })

  it('makes a long top line smaller', () => {
    const card = played(
      { extraTime: true, goalsAgainst: 1, goalsFor: 1, penalties: { against: 4, for: 5 } },
      { competition: 'Play-offs Conference League', round: 'halve finale, terugwedstrijd' },
    )

    expect(markup(card)).not.toContain('"fontSize":26,"justifyContent"')
    expect(markup(played())).toContain('"fontSize":26,"justifyContent"')
  })

  const names = Array.from({ length: 30 }, (_, index) => `Verzonnenaam${String.fromCharCode(65 + index)}`)

  it('drops the minutes and ends with "en nog" past three lines, with everyone in the alt text', () => {
    const card = played({ goals: names.map((name, index) => goal(name, index + 1)), goalsFor: 30 })
    const shown = texts(card)

    expect(shown).not.toContain('1’')
    expect(shown.find((text) => text.startsWith('en nog'))).toBeDefined()
    expect(shown).not.toContain(names.at(-1))
    expect(matchCardAlt(card)).toContain(`${names.at(-1)} 30'`)
  })

  it('has the kick-off and the stadium of a match to come, and no stand', () => {
    const card: MatchCard = {
      ...head,
      home: false,
      state: { kind: 'to-play', stadium: 'Proefstadion', time: '20:00' },
    }

    expect(texts(card)).toEqual([
      'Eredivisie',
      'wo 24 okt 2001',
      'Voorbeeld United',
      'tegen',
      'sc Heerenveen',
      '20:00',
      'Proefstadion',
    ])
    expect(matchCardAlt(card)).toBe(
      'Voorbeeld United tegen sc Heerenveen. Eredivisie, woensdag 24 oktober 2001, 20:00, Proefstadion. sc.heerenveen.org',
    )
  })

  it('says that a match is called off, and leaves out what we do not know', () => {
    const card: MatchCard = { ...head, state: { kind: 'to-play', stadium: undefined, time: 'uitgesteld' } }

    expect(texts(card)).toContain('uitgesteld')
    expect(matchCardAlt(card)).toBe(
      'sc Heerenveen tegen Voorbeeld United. Eredivisie, woensdag 24 oktober 2001, uitgesteld. sc.heerenveen.org',
    )
  })

  it('has no goals when the result is unknown', () => {
    const card: MatchCard = { ...head, state: { kind: 'unknown-result' } }

    expect(texts(card)).toEqual(['Eredivisie', 'wo 24 okt 2001', 'sc Heerenveen', 'Voorbeeld United'])
    expect(matchCardAlt(card)).toBe(
      'sc Heerenveen tegen Voorbeeld United. Eredivisie, woensdag 24 oktober 2001. sc.heerenveen.org',
    )
  })

  it('has another mark when a goal or the kick-off changes', () => {
    const mark = (card: MatchCard) => shareCardVersion(matchCardElement(card))
    const toPlay = (time: string): MatchCard => ({ ...head, state: { kind: 'to-play', stadium: undefined, time } })

    expect(mark(played({ goalsFor: 1 }))).toBe(mark(played({ goalsFor: 1 })))
    expect(mark(played({ goalsFor: 1 }))).not.toBe(mark(played({ goalsFor: 2 })))
    expect(mark(toPlay('20:00'))).not.toBe(mark(toPlay('18:45')))
  })

  it('makes a club name that does not fit smaller', () => {
    const card = played({ goalsFor: 1 }, { opponent: 'FC Verzonnen Vereniging van Vroeger en Nu' })
    const sizes = [...markup(card).matchAll(/"fontSize":(\d+),"fontWeight":\d+,"whiteSpace"/g)].map(([, size]) =>
      Number(size),
    )

    expect(sizes[0]).toBe(58)
    expect(sizes[1]).toBeLessThan(58)
  })

  it('draws 12 goals a side on the card as a PNG under 600 kB', async () => {
    const card = played({
      goals: [true, false].flatMap((ours) => names.slice(0, 12).map((name, index) => goal(name, index * 7 + 1, ours))),
      goalsAgainst: 12,
      goalsFor: 12,
    })
    const png = new DataView(await drawShareCard('many', matchCardElement(card)))

    expect([png.getUint32(16), png.getUint32(20)]).toEqual([1200, 630])
    expect(png.byteLength).toBeLessThan(600_000)
  })

  it('fetches nothing from elsewhere while drawing names the font lacks', async () => {
    const real = globalThis.fetch
    const outside: string[] = []
    const spy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const address = input instanceof Request ? input.url : String(input)

      if (address.startsWith('data:')) {
        return real(input, init)
      }
      outside.push(address)

      return Promise.reject(new Error('no network'))
    })
    const card = played({ goals: [goal('Ω 中 😀', 5)], goalsFor: 1 }, { opponent: 'Clüb 😀 中 Ω' })

    await drawShareCard('outside', matchCardElement(card))
    spy.mockRestore()

    expect(outside).toEqual([])
  })
})

describe('the stands above the timeline (issue 2926)', () => {
  const late = played({
    goals: [
      goal('Aalders', 12),
      goal('Proefman', 20, false),
      goal('Aalders', 33),
      goal('Voorbeeld', 41),
      goal('Proefman', 55, false),
      goal('De Testman', 70),
      goal('Proefman', 87, false),
      goal('De Testman', 90, true, { stoppageMinutes: 6 }),
    ],
    goalsAgainst: 3,
    goalsFor: 5,
  })

  it('has the final score at a last piece that is too short for it, and leaves out what it covers', () => {
    expect(texts(late)).toContain('5–3')
    expect(texts(late)).not.toContain('4–3')
    expect(texts(late)).toContain('4–2')
  })
})

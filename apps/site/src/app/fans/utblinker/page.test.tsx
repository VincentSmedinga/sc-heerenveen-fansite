import type * as React from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { RatingMatch, RatingPlayer, RatingWindow } from '#src/fans/rating'

import Shortcuts from '#src/app/@shortcuts/fans/utblinker/page'
import { expectShortcuts } from '#src/expect-shortcuts'

import RatingPage from './page'

/** The words of the link to `href`, without the tags around its last word and its arrow. */
const linkText = (html: string, href: string) =>
  new RegExp(`<a[^>]*href="${href}"[^>]*>(.*?)</a>`, 's').exec(html)?.[1]?.replaceAll(/<[^>]*>/g, '')

const {
  currentSupporter,
  fansMatchRatings,
  findOwnCoachRating,
  findOwnRatings,
  findRatingWindow,
  highestGradeRows,
  loadOwnGrades,
  loadRunningRatings,
  seasonsCredit,
  seasonWinners,
  useActionState,
} = vi.hoisted(() => ({
  currentSupporter: vi.fn(),
  fansMatchRatings: vi.fn(),
  findOwnCoachRating: vi.fn(),
  findOwnRatings: vi.fn(),
  findRatingWindow: vi.fn(),
  highestGradeRows: vi.fn(),
  loadOwnGrades: vi.fn(),
  loadRunningRatings: vi.fn(),
  seasonsCredit: vi.fn(),
  seasonWinners: vi.fn(),
  useActionState: vi.fn(),
}))

vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof React>()), useActionState }))
vi.mock('./actions', () => ({ saveRatingsAction: vi.fn() }))
vi.mock('#src/all-seasons-credit', () => ({ seasonsCredit }))
vi.mock('@fansite/db/match-records', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readMatchRecord: vi.fn(async () => undefined),
}))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/match-ratings', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fansMatchRatings,
  loadOwnGrades,
  loadRunningRatings,
  seasonWinners,
}))
vi.mock('#src/fans/highest-grades', () => ({ highestGradeRows }))
vi.mock('#src/fans/player-names', () => ({ readPlayerNames: vi.fn(async () => new Map()) }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter }))
// The figure of this season, which a test can change.
const counted = vi.hoisted(() => ({ season: 5 }))
vi.mock('#src/fans/game-figures', () => ({
  ratingFigures: () => Promise.resolve({ archive: 53_331, season: counted.season }),
}))
vi.mock('#src/fans/rating', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findOwnCoachRating,
  findOwnRatings,
  findRatingWindow,
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

const match: RatingMatch = {
  clubSlug: 'sparta-rotterdam',
  competition: 'Eredivisie',
  dateText: null,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 3,
  home: true,
  id: 1,
  kickoffAt: new Date('2026-11-21T19:45:00Z'),
  matchDate: '2026-11-21',
  opponent: 'Sparta Rotterdam',
  round: 'Speelronde 14',
  season: '2026/27',
  status: 'played',
}
const next: RatingMatch = {
  ...match,
  goalsAgainst: null,
  goalsFor: null,
  id: 2,
  kickoffAt: new Date('2026-11-28T19:45:00Z'),
  matchDate: '2026-11-28',
  opponent: 'FC Twente',
  status: 'scheduled',
}
const players: RatingPlayer[] = [
  { appearanceId: 11, assist: false, goal: false, minutes: 90, name: 'Luca Oyen', playerId: 111, position: 'doelman' },
  { appearanceId: 12, assist: false, goal: true, minutes: 75, name: 'Pim Spits', playerId: 112, position: 'aanvaller' },
]
const base = {
  closesAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
  match,
  next,
  startsAt: match.kickoffAt as Date,
}
const highest = {
  average: 9.2,
  clubSlug: 'testclub',
  competition: 'Eredivisie',
  count: 24,
  extraTime: false,
  goalsAgainst: 0,
  goalsFor: 1,
  home: true,
  href: undefined,
  matchDate: '2004-11-25',
  name: 'Testspeler',
  neutral: false,
  opponent: 'Testclub',
  penaltiesAgainst: null,
  penaltiesFor: null,
  place: 1,
  playerName: { surname: 'Testspeler' },
  round: 'Speelronde 1',
  season: '2004/05',
}
const open: RatingWindow = { ...base, coach: null, players, state: 'open' }
const coach = { name: 'Robin Veldman', staffId: 3 }
const supporter = { createdAt: new Date('2026-10-01T00:00:00Z'), disabledAt: null, id: 5 }

async function render(search: Record<string, string> = {}) {
  return renderToStaticMarkup(await RatingPage({ searchParams: Promise.resolve(search) }))
}

beforeEach(() => {
  currentSupporter.mockResolvedValue(undefined)
  fansMatchRatings.mockResolvedValue(undefined)
  findOwnRatings.mockResolvedValue(new Map())
  findOwnCoachRating.mockResolvedValue(undefined)
  findRatingWindow.mockResolvedValue(open)
  loadRunningRatings.mockResolvedValue([])
  seasonWinners.mockResolvedValue([])
  highestGradeRows.mockResolvedValue([])
  seasonsCredit.mockResolvedValue(null)
  useActionState.mockImplementation((_action: unknown, state: unknown) => [state, vi.fn()])
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

describe('the page of the Útblinker', () => {
  it('sends a blocked account to the page that says so', async () => {
    currentSupporter.mockResolvedValue({ ...supporter, disabledAt: new Date() })

    await expect(render()).rejects.toThrow('redirect to /fans/geblokkeerd')
  })

  it('has one h1, the card with the form in the wide column and "Spelregels" in the narrow one', async () => {
    currentSupporter.mockResolvedValue(supporter)

    const html = await render()

    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h2[^>]*>Geef je cijfers<\/h2>/)
    expect(html.indexOf('Geef je cijfers')).toBeLessThan(html.indexOf('Spelregels'))
    expect(html).toContain('<form')
    expect(html.match(/type="radio"/g)).toHaveLength(14)
  })

  it('shows a visitor the form to log in inside the card of the match, and no grades', async () => {
    const html = await render()

    expect(html).toMatch(/<h2[^>]*>Geef je cijfers<\/h2>[^]*<h3[^>]*>Inloggen<\/h3>[^]*name="e-mail"/)
    expect(html).toContain('Log in om cijfers te geven.')
    expect(html).toMatch(/name="terug"[^>]*value="\/fans\/utblinker"/)
    expect(html).not.toContain('Doe mee')
    expect(html).not.toContain('type="radio"')
    expect(html).not.toContain('Cijfers opslaan')
  })

  it('tells an account that was made after the match began that it takes part from the next one', async () => {
    currentSupporter.mockResolvedValue({ ...supporter, createdAt: new Date('2026-11-22T00:00:00Z') })

    const html = await render()

    expect(html).toContain('Je doet mee vanaf de volgende wedstrijd.')
    expect(html).not.toContain('type="radio"')
  })

  it('shows what was saved, with the link Wijzigen, once every player has a grade', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findOwnRatings.mockResolvedValue(
      new Map([
        [11, 6],
        [12, 8],
      ]),
    )

    const html = await render({ opgeslagen: '1' })

    expect(linkText(html, '/fans/utblinker\\?wijzigen=1')).toBe('Wijzigen')
    expect(html).not.toMatch(/<button[^>]*>Wijzigen/)
    expect(html).toMatch(/<h2[^>]*>Geef je cijfers<\/h2>/)
    expect(html).toContain('Jouw cijfers')
    expect(html).not.toContain('type="radio"')
  })

  it('shows the form again with the saved grades when the supporter wants to change them', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findOwnRatings.mockResolvedValue(
      new Map([
        [11, 6],
        [12, 8.5],
      ]),
    )
    useActionState.mockImplementation((_action: unknown, state: unknown) => [state, vi.fn()])

    const html = await render({ wijzigen: '1' })

    expect(html.match(/type="radio"/g)).toHaveLength(14)
    expect(html).toMatch(/<h2[^>]*>Geef je cijfers<\/h2>/)
    // 6, and 8 with "+½" (issue 1956).
    expect(html.match(/checked/g)).toHaveLength(3)
    expect(html).toContain('name="half-12" checked=""')
    expect(html).toContain('Cijfers opslaan')
  })

  it('shows the form, and not the saved view, while one player still has no grade', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findOwnRatings.mockResolvedValue(new Map([[11, 6]]))

    const html = await render()

    expect(html).toContain('Cijfers opslaan')
    expect(html).not.toContain('Jouw cijfers')
  })

  it('adds the coach to the form, and shows the saved view only once he has a grade too', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findRatingWindow.mockResolvedValue({ ...open, coach })
    findOwnRatings.mockResolvedValue(
      new Map([
        [11, 6],
        [12, 8],
      ]),
    )

    const form = await render()

    expect(form.match(/type="radio"/g)).toHaveLength(21)
    expect(form).toContain('Robin Veldman')
    expect(form).toContain('Cijfers opslaan')
    expect(form).toContain('en de trainer')

    findOwnCoachRating.mockResolvedValue(9)

    const saved = await render()

    expect(saved).toContain('Robin Veldman')
    expect(linkText(saved, '/fans/utblinker\\?wijzigen=1')).toBe('Wijzigen')
    expect(saved).not.toContain('Je cijfers staan')
    expect(saved).not.toContain('type="radio"')
  })

  it('has no group for a coach when the match has none', async () => {
    currentSupporter.mockResolvedValue(supporter)

    const html = await render()

    expect(html).not.toContain('Trainer')
    expect(findOwnCoachRating).not.toHaveBeenCalled()
  })

  it('has no form and the tag "Nog niet open" while the record is not finished', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findRatingWindow.mockResolvedValue({ ...base, state: 'waiting' })

    const html = await render()

    expect(html).toContain('Nog niet open')
    expect(html).toContain('De wedstrijdgegevens van deze wedstrijd zijn nog niet af.')
    expect(html).not.toContain('<form')
  })

  it('has no form and the card "Volgende wedstrijd" when the window is closed', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findRatingWindow.mockResolvedValue({ ...base, coach: null, players, state: 'closed' })

    const html = await render()

    expect(html).toMatch(/<h2[^>]*>Volgende wedstrijd<\/h2>/)
    expect(html).toContain('Na sc Heerenveen – FC Twente (zaterdag 28 november)')
    expect(html).not.toContain('<form')
  })

  it('says it without a date when the first match of 2027 is not known', async () => {
    findRatingWindow.mockResolvedValue({ beforeStart: true, state: 'none' })

    const html = await render()

    expect(html).toContain('Útblinker begint in 2027. Zodra de eerste wedstrijd van dat jaar is gespeeld')
  })

  it('says Útblinker starts in 2027 before the first match of that year, with no form', async () => {
    findRatingWindow.mockResolvedValue({
      beforeStart: true,
      next: {
        ...next,
        kickoffAt: new Date('2027-01-09T19:45:00Z'),
        matchDate: '2027-01-09',
        opponent: 'AZ',
      },
      state: 'none',
    })

    const html = await render()

    expect(html).toContain(
      'Útblinker begint in 2027. Na sc Heerenveen – AZ (zaterdag 9 januari) geef je hier je cijfers',
    )
    expect(html).not.toContain('<form')
  })
})

const running = (appearanceId: number, name: string, average: number, count: number) => ({
  appearanceId,
  average,
  count,
  name,
  playerId: appearanceId,
})

describe('the saved grades before the window is closed', () => {
  const grades = new Map([
    [11, 6],
    [12, 8],
  ])

  it('shows a supporter who gave every grade only the own grades, with no average', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findOwnRatings.mockResolvedValue(grades)

    const html = await render()

    expect(html).toContain('Jouw cijfers')
    expect(html).not.toContain('tussenstand')
    expect(html).not.toContain('nog te weinig cijfers')
    expect(html).not.toContain('>Gem<')
  })
})

describe('the result of a closed window', () => {
  const closed: RatingWindow = { ...base, coach: null, players, state: 'closed' }
  const result = {
    players: [running(11, 'Luca Oyen', 7.3, 12), running(12, 'Pim Spits', 8.5, 3)],
    supporters: 12,
    winner: running(11, 'Luca Oyen', 7.3, 12),
  }

  it('shows everyone the Uitblinker and the table under the card for the next match', async () => {
    findRatingWindow.mockResolvedValue(closed)
    fansMatchRatings.mockResolvedValue(result)

    const html = await render()

    expect(html.indexOf('Volgende wedstrijd')).toBeLessThan(html.indexOf('Uitslag van de laatste wedstrijd'))
    expect(html).toContain('Uitblinker van de wedstrijd')
    expect(html).toContain('12 fans gaven cijfers.')
    expect(currentSupporter).toHaveBeenCalled()
  })

  it('has no result card when nobody rated, or while the window is open', async () => {
    findRatingWindow.mockResolvedValue(closed)

    expect(await render()).not.toContain('Uitslag van de laatste wedstrijd')

    findRatingWindow.mockResolvedValue(open)
    fansMatchRatings.mockResolvedValue(result)

    expect(await render()).not.toContain('Uitslag van de laatste wedstrijd')
  })
})

describe('the way in to the Útblinker', () => {
  it('is not there while the window waits, is closed or has no match', async () => {
    for (const window of [
      { ...base, state: 'waiting' },
      { ...base, coach: null, players, state: 'closed' },
      { state: 'none' },
    ] satisfies RatingWindow[]) {
      findRatingWindow.mockResolvedValue(window)

      expect(await render()).not.toContain('name="e-mail"')
    }
  })
})

describe('the cards beside the game', () => {
  const winners = [
    {
      average: 7.8,
      clubSlug: 'sparta-rotterdam',
      goalsAgainst: 1,
      goalsFor: 3,
      home: true,
      matchDate: '2026-11-21',
      matchId: 1,
      name: 'Dylan Vente',
      opponent: 'Sparta Rotterdam',
      season: '2026/27',
    },
  ]
  const closed: RatingWindow = { ...base, coach: null, players, state: 'closed' }
  const states: [string, RatingWindow][] = [
    ['open', open],
    ['waiting', { ...base, state: 'waiting' }],
    ['closed', closed],
    ['without a match', { state: 'none' }],
  ]
  const order = (html: string, names: string[]) =>
    names
      .map((name) => [name, html.indexOf(`>${name}</h2>`)] as const)
      .toSorted(([, one], [, other]) => one - other)
      .map(([name]) => name)

  it.each(states)(
    'has "In cijfers", the winners, the highest and the rules for a visitor: %s',
    async (_name, window) => {
      highestGradeRows.mockResolvedValue([highest])
      findRatingWindow.mockResolvedValue(window)
      seasonWinners.mockResolvedValue(winners)
      currentSupporter.mockResolvedValue(undefined)

      const html = await render()

      expect(html).toContain('aria-label="De cijfers en de spelregels"')
      expect(order(html, ['In cijfers', 'Uitblinkers', 'Hoogste cijfers', 'Spelregels'])).toEqual([
        'In cijfers',
        'Uitblinkers',
        'Hoogste cijfers',
        'Spelregels',
      ])
      expect(html).toContain('href="/fans/utblinker/van-het-jaar"')
      // Nobody is named as a supporter and no grade of one's own is read.
      expect(html).not.toContain('Jij gaf')
      expect(loadOwnGrades).not.toHaveBeenCalled()
      expect(html).toContain('53.331')
      expect(html).toContain('cijfers in het archief van de Fansite, 2001 tot 2007')
      expect(html).toContain('fans gaven dit seizoen cijfers')
      expect(html).not.toContain('Vorige ronde')
      expect(html).not.toContain('Je punten')
    },
  )

  it.each(states)(
    'has "Vorige ronde", the winners, the highest and the rules for a supporter: %s',
    async (_name, window) => {
      highestGradeRows.mockResolvedValue([highest])
      findRatingWindow.mockResolvedValue(window)
      seasonWinners.mockResolvedValue(winners)
      loadOwnGrades.mockResolvedValue([
        { grade: 9.5, name: 'Dylan Vente' },
        { grade: 7, name: 'Sven van Beek' },
      ])
      currentSupporter.mockResolvedValue(supporter)

      const html = await render()

      expect(order(html, ['Vorige ronde', 'Uitblinkers', 'Hoogste cijfers', 'Spelregels'])).toEqual([
        'Vorige ronde',
        'Uitblinkers',
        'Hoogste cijfers',
        'Spelregels',
      ])
      expect(html).toContain('Uitblinker: <strong>Dylan Vente</strong>, gemiddeld <span')
      expect(html).toContain('Jij gaf hem 9½. Jouw hoogste: Dylan Vente.')
      expect(html).toContain('href="/wedstrijden/2026-27/2026-11-21-sparta-rotterdam"')
      expect(html).toContain('href="/fans/utblinker/van-het-jaar"')
      expect(html).not.toContain('In cijfers')
      // Uitblinker has no points and no ranking.
      expect(html).not.toContain('Je punten')
      expect(html).not.toContain('>Stand</h2>')
    },
  )

  it('names a winning head coach as the trainer, with the grade the supporter gave him (#2682)', async () => {
    findRatingWindow.mockResolvedValue(closed)
    seasonWinners.mockResolvedValue([{ ...winners[0], name: 'Robin Veldman (trainer)', trainer: true }])
    loadOwnGrades.mockResolvedValue([
      { grade: 8.5, name: 'Robin Veldman (trainer)' },
      { grade: 7, name: 'Sven van Beek' },
    ])
    currentSupporter.mockResolvedValue(supporter)

    const html = await render()

    expect(html).toContain('Uitblinker: <strong>Robin Veldman (trainer)</strong>')
    expect(html).toContain('Jij gaf hem 8½. Jouw hoogste: Robin Veldman (trainer).')
    // The table "Uitblinkers" says it too.
    expect(html.match(/Robin Veldman \(trainer\)/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('says that the season has no Útblinker yet instead of the list, and has no "Vorige ronde"', async () => {
    seasonWinners.mockResolvedValue([])
    currentSupporter.mockResolvedValue(supporter)

    const html = await render()

    expect(html).toContain('Dit seizoen is er nog geen Uitblinker.')
    expect(html).not.toContain('Vorige ronde')
  })

  it('credits the seasons of the highest grades too', async () => {
    highestGradeRows.mockResolvedValue([highest])

    await render()

    expect(seasonsCredit).toHaveBeenLastCalledWith(expect.objectContaining({ also: ['2004/05'], seasons: 'games' }))
  })

  it('reads the season of the match, and the running season without a match', async () => {
    await render()

    expect(seasonWinners).toHaveBeenLastCalledWith('2026/27')

    vi.useFakeTimers({ now: new Date('2027-09-01T12:00:00Z'), toFake: ['Date'] })
    findRatingWindow.mockResolvedValue({ state: 'none' })
    currentSupporter.mockResolvedValue(supporter)

    await render()

    expect(seasonWinners).toHaveBeenLastCalledWith('2027/28')

    vi.useRealTimers()
  })
})

describe('the figure of this season in "In cijfers"', () => {
  it('counts the fans in the singular for one, and in the plural for none (#2352)', async () => {
    const usual = counted.season

    counted.season = 1
    expect(await render()).toContain('fan gaf dit seizoen cijfers')

    counted.season = 0
    expect(await render()).toContain('fans gaven dit seizoen cijfers')
    counted.season = usual
  })
})

describe('the bar "Op deze pagina:" of Útblinker', () => {
  const bar = () => Shortcuts({ searchParams: Promise.resolve({}) })

  it('has none for a visitor without a grade that counts, with fewer than five cards', async () => {
    expect(expectShortcuts(await bar(), await render())).toBeLessThan(5)
  })

  it('links a visitor to the winners and the highest grades too', async () => {
    highestGradeRows.mockResolvedValue([highest])

    expect(expectShortcuts(await bar(), await render())).toBe(5)
  })
})

describe('the bar "Op deze pagina:" of Útblinker, with a closed window', () => {
  it('links to each card of a supporter: the next match, its result and the side cards', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findRatingWindow.mockResolvedValue({ ...base, coach: null, players, state: 'closed' })
    fansMatchRatings.mockResolvedValue({ coach: null, players: [], supporters: 1 })
    seasonWinners.mockResolvedValue([
      {
        average: 7,
        clubSlug: 'testclub',
        matchDate: '2026-11-21',
        matchId: 1,
        name: 'Wiersma',
        opponent: 'Testclub',
        season: '2026/27',
      },
    ])
    loadOwnGrades.mockResolvedValue([])
    highestGradeRows.mockResolvedValue([highest])

    expect(expectShortcuts(await Shortcuts({ searchParams: Promise.resolve({}) }), await render())).toBe(6)
  })
})

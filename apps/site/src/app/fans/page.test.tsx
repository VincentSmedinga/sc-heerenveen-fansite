import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/fans/page'
import { expectShortcuts } from '#src/expect-shortcuts'

import FansPage from './page'

const { currentSupporter } = vi.hoisted(() => ({
  currentSupporter: vi.fn((): Promise<undefined | { createdAt: Date; screenName: string }> =>
    Promise.resolve(undefined),
  ),
}))

const { findRatingWindow } = vi.hoisted(() => ({
  findRatingWindow: vi.fn(() => Promise.resolve<object>({ state: 'closed' })),
}))

const { readFantestCard, readFjouwerCard, readPrognoseCard, readTribuneCard, readUitblinkerCard } = vi.hoisted(() => ({
  readFantestCard: vi.fn(),
  readFjouwerCard: vi.fn(),
  readPrognoseCard: vi.fn(),
  readTribuneCard: vi.fn(),
  readUitblinkerCard: vi.fn(),
}))

// What a card says is tested with its reader; here the page shows the cards it gets.
vi.mock('./read-game-cards', () => ({ readFantestCard, readFjouwerCard, readPrognoseCard }))
vi.mock('./uitblinker-card', async (importOriginal) => ({ ...(await importOriginal<object>()), readUitblinkerCard }))
vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/rating', async (importOriginal) => ({ ...(await importOriginal<object>()), findRatingWindow }))
vi.mock('./tribune-card', () => ({ readTribuneCard }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter }))
vi.mock('#src/fans/game-figures', () => ({
  fourFigures: vi.fn(() => Promise.resolve({ season: 3 })),
  predictionFigures: vi.fn(() => Promise.resolve({ archive: 17_119, season: 6 })),
  quizFigures: vi.fn(() => Promise.resolve({ played: 2052, quizzes: 42 })),
  ratingFigures: vi.fn(() => Promise.resolve({ archive: 53_331, season: 5 })),
}))
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
}))

/** A card as the readers give it. */
const cardOf = (game: string, heading: string) => ({
  action: { href: `/fans/${game}`, label: `Naar ${heading}` },
  game,
  heading,
  lines: [],
  tag: { text: 'Open', tone: 'open' },
})

/** Every game has its card, as in the site. */
function mockCards() {
  readPrognoseCard.mockResolvedValue(cardOf('prognose', 'Foarsizzing'))
  readUitblinkerCard.mockResolvedValue(cardOf('uitblinker', 'Útblinker'))
  readFjouwerCard.mockResolvedValue(cardOf('fjouwer', 'Fjouwer'))
  readFantestCard.mockResolvedValue(cardOf('fantest', 'Fankwis'))
  readTribuneCard.mockResolvedValue(cardOf('tribune', 'Fan ’e tribune'))
}

beforeEach(mockCards)

/** The custom property of the main with the areas of a width, as rows of names. */
const areasOf = (html: string, width: 'narrow' | 'wide') =>
  [...(new RegExp(`--hf-page-areas-${width}:(.*?);--`).exec(html)?.[1] ?? '').matchAll(/&quot;(.*?)&quot;/g)].map(
    ([, row]) => (row ?? '').split(' '),
  )

/** The h2 in the cell of an area, from the cells of the page in the order of the source. */
function headingIn(html: string, area: string) {
  const start = html.indexOf(`grid-area:${area}"`)

  if (start === -1) {
    return undefined
  }

  const end = html.indexOf('grid-area:', start + 1)

  return /<h2[^>]*>(.*?)<\/h2>/.exec(html.slice(start, end === -1 ? undefined : end))?.[1]
}

/** The cards on a wide screen, row by row: the h2 of each, `null` for an empty half. */
const rows = (html: string) =>
  areasOf(html, 'wide')
    .filter(([name]) => name !== 'head' && name !== 'links')
    .map((row) => row.map((name) => (name === '.' ? null : headingIn(html, name))))

describe('FansPage', () => {
  it('counts the visit of a supporter who is logged in', async () => {
    currentSupporter.mockClear()
    await render()

    expect(currentSupporter).toHaveBeenCalledOnce()
  })

  it('gives each game a strip with a link to it, for a visitor too, and no button on a card of a game', async () => {
    const html = await render()

    expect(html.match(/class="hf-card-strip"/g)).toHaveLength(4)
    expect(html).toContain('<div class="hf-card-strip"><p><a href="/fans/foarsizzing">')
    expect(html).not.toContain('<form class="hf-form" noValidate="" action="/fans/foarsizzing"')
  })

  it('says "Je bent uitgelogd." above the cards after logging out, and not otherwise', async () => {
    const html = await render({ uitgelogd: '1' })

    expect(html).toContain('Je bent uitgelogd.')
    expect(html.indexOf('Je bent uitgelogd.')).toBeLessThan(html.indexOf('Log in om mee te doen.'))
    expect(await render()).not.toContain('uitgelogd')
  })
})

describe('FansPage, for a supporter who is logged in', () => {
  const supporter = (screenName: string, blocked = false) => ({
    blocked,
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
    screenName,
  })

  afterEach(() => currentSupporter.mockResolvedValue(undefined))

  it('shows no card to log in, and no line with the screen name or the link to Mijn account', async () => {
    currentSupporter.mockResolvedValue(supporter('Tjalle99'))
    const html = await render()

    expect(html).not.toContain('Log in om mee te doen.')
    expect(html).not.toContain('Je bent ingelogd als')
    expect(html).not.toContain('Tjalle99')
    expect(html).not.toContain('href="/fans/mijn-account"')
    expect(html.match(/<h1/g)).toHaveLength(1)
  })

  it('gives every card a strip with a link to its game, and no button', async () => {
    currentSupporter.mockResolvedValue(supporter('Tjalle99'))
    const html = await render()

    expect(html.match(/class="hf-card-strip"/g)).toHaveLength(5)
    expect(html).not.toContain('<button')

    for (const game of ['prognose', 'uitblinker', 'fjouwer', 'fantest', 'tribune']) {
      expect(html).toContain(`href="/fans/${game}"`)
    }
  })

  it('shows the line without the welcome, on a later visit', async () => {
    currentSupporter.mockResolvedValue(supporter('Tjalle99'))

    expect(await render()).not.toContain('Welkom,')
  })

  it('puts the notice above the cards', async () => {
    currentSupporter.mockResolvedValue(supporter('Tjalle99'))
    const html = await render({ uitgelogd: '1' })

    expect(html.indexOf('Je bent uitgelogd.')).toBeLessThan(html.indexOf('grid-area:prognose'))
  })

  it('shows a blocked account no card to log in either', async () => {
    currentSupporter.mockResolvedValue(supporter('Tjalle99', true))
    const html = await render()

    expect(html).not.toContain('Log in om mee te doen.')
  })

  it('never puts the screen name into the page as HTML', async () => {
    currentSupporter.mockResolvedValue({ ...supporter('<b>x</b>'), createdAt: new Date() })
    const html = await render({ welkom: '1' })

    expect(html).not.toContain('<b>x</b>')
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
  })
})

describe('FansPage, after confirming a new account', () => {
  const welcome = 'Welkom, Tjalle99. Je account is klaar en je blijft op dit apparaat ingelogd.'
  const supporter = (createdAt: Date) => ({ createdAt, screenName: 'Tjalle99' })
  const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000)

  afterEach(() => currentSupporter.mockResolvedValue(undefined))

  it('welcomes the supporter by the screen name of the session, above the cards', async () => {
    currentSupporter.mockResolvedValue(supporter(minutesAgo(1)))
    const html = await render({ welkom: '1' })

    expect(html).toContain(welcome)
    expect(html.indexOf(welcome)).toBeLessThan(html.indexOf('grid-area:prognose'))
    expect(html).not.toContain('Log in om mee te doen.')
  })

  it('takes the name from the session and never from the address', async () => {
    currentSupporter.mockResolvedValue(supporter(minutesAgo(1)))

    expect(await render({ naam: 'Anders', welkom: '1' })).not.toContain('Anders')
  })

  it('shows nothing without the mark, without a session, or long after the account was made', async () => {
    currentSupporter.mockResolvedValue(supporter(minutesAgo(1)))

    expect(await render()).not.toContain('Welkom,')

    currentSupporter.mockResolvedValue(undefined)

    expect(await render({ welkom: '1' })).not.toContain('Welkom,')

    currentSupporter.mockResolvedValue(supporter(minutesAgo(60)))

    expect(await render({ welkom: '1' })).not.toContain('Welkom,')
  })
})

/** The page as HTML, with these parameters in its address. */
async function render(searchParams: Record<string, string> = {}) {
  return renderToStaticMarkup(await FansPage({ searchParams: Promise.resolve(searchParams) }))
}

describe('FansPage, for a visitor who is not logged in', () => {
  afterEach(() => {
    vi.resetAllMocks()
    currentSupporter.mockResolvedValue(undefined)
  })

  const headings = (html: string) => [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(([, text]) => text)

  it('shows the intro, the card to log in first, and for each game the card and the card "In cijfers"', async () => {
    const html = await render()

    expect(html).toContain(
      'Voorspel de uitslag, geef de spelers een cijfer, kies de vier die jij opstelt en doe de Fankwis.',
    )
    expect(headings(html)).toEqual([
      'Inloggen',
      'Foarsizzing',
      'In cijfers van Foarsizzing',
      'Útblinker',
      'In cijfers van Útblinker',
      'Fjouwer',
      'In cijfers van Fjouwer',
      'Fankwis',
      'In cijfers van Fankwis',
    ])
    expect(html).toContain('Log in om mee te doen. We mailen je een link en een code. Je hebt geen wachtwoord nodig.')
    expect(html).toMatch(/name="terug"[^>]*value="\/fans"/)
    expect(html).toContain('<a href="/privacy#account">Wat we bewaren als je een account hebt</a>')
  })

  it('shows the figures as they are, with a point between the thousands', async () => {
    const text = (await render()).replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')

    expect(text).toContain('6 fans voorspelden dit seizoen')
    expect(text).toContain('17.119 voorspellingen in het archief van de Fansite, 2001 tot 2007')
    expect(text).toContain('53.331 cijfers in het archief van de Fansite, 2001 tot 2007')
    expect(text).toContain('Nieuw dit seizoen: de eerste stand is van jou en de anderen')
    expect(text).toContain('42 quizzen in het archief van de Fansite, 2001 tot 2005')
    expect(text).toContain('2.052 keer gespeeld, toen')
  })

  it('says before the first match of 2027 that Útblinker starts after the winter break (#2352)', async () => {
    const next = { home: true, opponent: 'AZ' }
    const before = 'Útblinker begint na de winterstop.'

    findRatingWindow.mockResolvedValue({ beforeStart: true, next, state: 'none' })

    expect(await render()).toContain(
      `${before} Na de eerste wedstrijd van 2027, sc Heerenveen – AZ, geef je de spelers en de trainer een cijfer.`,
    )

    findRatingWindow.mockResolvedValue({ beforeStart: true, state: 'none' })
    const html = await render()

    expect(html).toContain(before)
    expect(html).not.toContain('Na de eerste wedstrijd van 2027')
    expect(html).not.toContain('Geef de spelers van de laatste wedstrijd een cijfer.')
  })

  it('invites to rate the players of the last match after the start (#2352)', async () => {
    for (const state of ['open', 'waiting', 'closed']) {
      findRatingWindow.mockResolvedValue({ state })
      const html = await render()

      expect(html).toContain('Geef de spelers van de laatste wedstrijd een cijfer.')
      expect(html).not.toContain('winterstop')
    }
  })

  it('keeps the invitation and logs when the window of Útblinker can not be read (#2352)', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    findRatingWindow.mockRejectedValue(new Error('no database'))

    expect(await render()).toContain('Geef de spelers van de laatste wedstrijd een cijfer.')
    expect(log).toHaveBeenCalledWith('Could not read the game Útblinker for a visitor of the page Fans: no database')
  })

  it('counts the figure of the season in the singular for one fan, and in the plural for none or more (#2352)', async () => {
    const { fourFigures, predictionFigures, ratingFigures } = await import('#src/fans/game-figures')
    const texts = async (count: number) => {
      vi.mocked(fourFigures).mockResolvedValue({ season: count })
      vi.mocked(predictionFigures).mockResolvedValue({ archive: 17_119, season: count })
      vi.mocked(ratingFigures).mockResolvedValue({ archive: 53_331, season: count })

      return (await render()).replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ')
    }
    const one = await texts(1)

    expect(one).toContain('1 fan gaf dit seizoen cijfers')
    expect(one).toContain('1 fan voorspelde dit seizoen')
    expect(one).toContain('1 fan koos dit seizoen zijn vier')

    for (const count of [0, 2]) {
      const more = await texts(count)

      expect(more).toContain(`${count} fans gaven dit seizoen cijfers`)
      expect(more).toContain(`${count} fans voorspelden dit seizoen`)
      expect(more).toContain(`${count} fans kozen dit seizoen hun vier`)
    }
  })

  it('does not read the cards of the games, which are for a supporter', async () => {
    await render()

    for (const read of [readPrognoseCard, readUitblinkerCard, readFjouwerCard, readFantestCard, readTribuneCard]) {
      expect(read).not.toHaveBeenCalled()
    }
  })

  it('puts the card to log in on a row of its own and a game with its figures on each next row', async () => {
    expect(rows(await render())).toEqual([
      ['Inloggen', 'Inloggen'],
      ['Foarsizzing', 'In cijfers van Foarsizzing'],
      ['Útblinker', 'In cijfers van Útblinker'],
      ['Fjouwer', 'In cijfers van Fjouwer'],
      ['Fankwis', 'In cijfers van Fankwis'],
    ])
  })

  it('has the cards of the games, then the figures, in the same order on a phone', async () => {
    expect(areasOf(await render(), 'narrow')).toEqual([
      ['head'],
      ['login'],
      ['prognose'],
      ['prognose-cijfers'],
      ['uitblinker'],
      ['uitblinker-cijfers'],
      ['fjouwer'],
      ['fjouwer-cijfers'],
      ['fantest'],
      ['fantest-cijfers'],
      ['links'],
    ])
  })

  it('lets a game stand alone on the left when its figures can not be read', async () => {
    const { fourFigures } = await import('#src/fans/game-figures')

    vi.mocked(fourFigures).mockRejectedValueOnce(new Error('no database'))
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(rows(await render())[3]).toEqual(['Fjouwer', null])
  })
})

describe('FansPage, the cards of a supporter', () => {
  const supporter = { createdAt: new Date('2026-01-01'), disabledAt: null, id: 5, screenName: 'Tjalle99' }
  const headings = (html: string) => [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(([, text]) => text)

  beforeEach(() => currentSupporter.mockResolvedValue(supporter))

  afterEach(() => {
    vi.resetAllMocks()
    currentSupporter.mockResolvedValue(undefined)
  })

  it('shows a card for each game in the order of the bar, and gives the session to the readers', async () => {
    const html = await render()

    expect(headings(html)).toEqual(['Foarsizzing', 'Útblinker', 'Fjouwer', 'Fankwis', 'Fan ’e tribune'])
    expect(html).not.toContain('In cijfers')
    expect(html).not.toContain('name="e-mail"')

    for (const read of [readPrognoseCard, readUitblinkerCard, readFjouwerCard, readFantestCard]) {
      expect(read).toHaveBeenCalledWith(supporter)
    }
  })

  it('puts the cards in rows of two, in their order, and as high as the highest of the row', async () => {
    const html = await render()

    expect(rows(html)).toEqual([
      ['Foarsizzing', 'Útblinker'],
      ['Fjouwer', 'Fankwis'],
      ['Fan ’e tribune', null],
    ])
    expect(html.match(/hf-game-status-card/g)).toHaveLength(5)
  })

  it('leaves the right half of an odd last row empty, and no card of a game that could not be read', async () => {
    readFjouwerCard.mockResolvedValue(undefined)

    expect(rows(await render())).toEqual([
      ['Foarsizzing', 'Útblinker'],
      ['Fankwis', 'Fan ’e tribune'],
    ])
  })

  it('has the heading on top, a cell for each card and the links under them, in that order', async () => {
    const html = await render()
    const order = ['head', 'prognose', 'uitblinker', 'fjouwer', 'fantest', 'tribune', 'links'].map((area) =>
      html.indexOf(`grid-area:${area}"`),
    )

    expect(order.every((index) => index >= 0)).toBe(true)
    expect(order).toEqual(order.toSorted((a, b) => a - b))
    // On a phone the same order, in one column.
    expect(areasOf(html, 'narrow')).toEqual([
      ['head'],
      ['prognose'],
      ['uitblinker'],
      ['fjouwer'],
      ['fantest'],
      ['tribune'],
      ['links'],
    ])
    // Each card stands in a cell of the grid itself: no column around it and no new landmarks.
    expect(html).not.toContain('hf-page-section')
    expect(html).not.toContain('hf-card-columns')
  })
})

describe('the bar "Op deze pagina:" of Fans', () => {
  const bar = () => Shortcuts({ searchParams: Promise.resolve({}) })

  afterEach(() => currentSupporter.mockResolvedValue(undefined))

  it('links to each card for a visitor: the way in, and each game with its figures', async () => {
    expect(expectShortcuts(await bar(), await render())).toBe(9)
  })

  it('links to each card of a supporter, and is gone with fewer than five', async () => {
    currentSupporter.mockResolvedValue({ createdAt: new Date('2026-12-01T00:00:00Z'), screenName: 'Tjalle99' })

    expect(expectShortcuts(await bar(), await render())).toBe(5)

    readTribuneCard.mockResolvedValue(undefined)

    expect(expectShortcuts(await bar(), await render())).toBe(4)
  })
})

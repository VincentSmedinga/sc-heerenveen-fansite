import { readdirSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { pages } from '../pages'
import sitemap from './sitemap'

const {
  getAllMatches,
  getAllRecordAddresses,
  getClubRecords,
  getPlayerAssistSlugs,
  getPlayerCardSlugs,
  getPlayerCleanSheetSlugs,
  getPlayerGoalSlugs,
  getPlayerRatingSlugs,
  getPlayerSlugs,
  getPublishedArticles,
  loadArchive,
} = vi.hoisted(() => ({
  getAllMatches: vi.fn(),
  getAllRecordAddresses: vi.fn(),
  getClubRecords: vi.fn(),
  getPlayerAssistSlugs: vi.fn(),
  getPlayerCardSlugs: vi.fn(),
  getPlayerCleanSheetSlugs: vi.fn(),
  getPlayerGoalSlugs: vi.fn(),
  getPlayerRatingSlugs: vi.fn(),
  getPlayerSlugs: vi.fn(),
  getPublishedArticles: vi.fn(),
  loadArchive: vi.fn(),
}))

vi.mock('../articles', () => ({ getPublishedArticles }))
vi.mock('../matches', async (importOriginal) => ({ ...(await importOriginal<object>()), getAllMatches }))
vi.mock('../database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('../fans/fantest-months', async (importOriginal) => ({ ...(await importOriginal<object>()), loadArchive }))
vi.mock('../opponents', () => ({
  clubScorersAddress: (slug: string) => `/tegenstanders/${slug}/doelpuntenmakers`,
  clubScorersMinimum: 5,
  clubScoresAddress: (slug: string) => `/tegenstanders/${slug}/uitslagen`,
  getClubRecords,
  opponentsPath: '/tegenstanders',
}))
vi.mock('../record-data', () => ({ getAllRecordAddresses }))
vi.mock('../player-page', () => ({
  getPlayerAssistSlugs,
  getPlayerCardSlugs,
  getPlayerCleanSheetSlugs,
  getPlayerGoalSlugs,
  getPlayerRatingSlugs,
  getPlayerSlugs,
  playerAddress: (slug: string) => `/spelers/${slug}`,
}))

// The pages that are not in the sitemap on purpose, as paths such as '/beheer'. A new page.tsx
// that isn't in the list of pages in pages.ts must be named here, so a new page doesn't forget
// the sitemap.
const notInSitemap: string[] = [
  // The page of the gate of acceptance (#302): it exists on acceptance alone, never indexed.
  '/toegang',
  // The form of a fan's story at a match (#2230): personal and never indexed.
  '/fans/fan-e-tribune/wedstrijden/[seizoen]/[wedstrijd]',
  // The stories of fans at a match (#2232): never indexed.
  // The form of a fan's story at a player and the stories at a player (#2233): as above.
  '/fans/fan-e-tribune/spelers/[speler]',
  '/spelers/[seizoen]/tribune',
  // The lists of a player (#2525, #2526): the sitemap lists them from the database.
  '/spelers/[seizoen]/doelpunten',
  '/spelers/[seizoen]/assists',
  '/spelers/[seizoen]/kaarten',
  '/spelers/[seizoen]/de-nul',
  '/spelers/[seizoen]/cijfers',
  '/wedstrijden/[seizoen]/[wedstrijd]/tribune',
  // The pages of a season of the cup and of Europa (#2805, #2806): as the other pages of a
  // season, not listed.
  '/wedstrijden/beker/[seizoen]',
  '/wedstrijden/europa/[seizoen]',
  '/beheer',
  '/beheer/accounts',
  '/beheer/accounts/[id]',
  '/beheer/accounts/nieuw',
  '/beheer/mijn-account',
  '/beheer/supporters',
  '/beheer/supporters/[id]',
  '/beheer/supporters/adressen',
  '/beheer/tribune',
  '/beheer/lezerspost',
  '/beheer/artikelen',
  '/beheer/artikelen/[id]',
  '/beheer/artikelen/[id]/versies/[nummer]',
  '/beheer/artikelen/[id]/voorbeeld',
  '/beheer/artikelen/nieuw',
  '/beheer/fantest',
  '/beheer/fantest/[id]',
  '/beheer/fantest/[id]/voorbeeld',
  '/beheer/fantest/nieuw',
  '/beheer/gegevens',
  '/beheer/stand',
  '/beheer/bezoek',
  '/beheer/thema',
  '/beheer/wedstrijden',
  '/beheer/wedstrijden/nieuw',
  '/beheer/wedstrijden/kwaliteit',
  '/beheer/wedstrijden/kwaliteit/[seizoen]',
  '/beheer/wedstrijden/kwaliteit/formaties',
  '/beheer/wedstrijden/[id]/[[...deel]]',
  '/beheer/wedstrijden/[id]/citaten',
  '/beheer/wedstrijden/[id]/tegenstander',
  '/beheer/wedstrijden/[id]/gegevens',
  '/beheer/wedstrijden/[id]/gegevens/afgelopen',
  '/beheer/wedstrijden/[id]/gegevens/live',
  '/beheer/wedstrijden/[id]/gegevens/plakken',
  '/beheer/wedstrijden/[id]/gegevens/voorbeeld',
  '/beheer/personen/[id]/[[...deel]]',
  '/beheer/spelers',
  '/beheer/spelers/nieuw',
  '/beheer/spelers/[id]',
  '/beheer/spelers/samenvoegen',
  '/beheer/spelers/staf',
  '/beheer/spelers/staf/[id]',
  '/beheer/stadions',
  '/beheer/stadions/clubs',
  '/beheer/stadions/kwaliteit',
  '/beheer/stadions/[club]',
  '/beheer/stadions/stadion/[id]',
  '/beheer/clubs',
  '/beheer/clubs/[club]',
  '/beheer/clubs/samenvoegen',
  '/beheer/scheidsrechters',
  '/beheer/scheidsrechters/[id]',
  '/beheer/scheidsrechters/samenvoegen',
  '/beheer/spelers/kwaliteit/spelerscijfers/[seizoen]',
  '/beheer/spelers/kwaliteit/spelersgegevens/[seizoen]',
  '/beheer/spelers/kwaliteit/personen',
  '/beheer/spelers/kwaliteit/personen/[letter]',
  '/beheer/spelers/kwaliteit/personen/snel',
  '/beheer/clubs/kwaliteit',
  '/beheer/spelers/kwaliteit/namen',
  '/beheer/spelers/kwaliteit/niet-beschikbaar',
  '/beheer/spelers/kwaliteit/leeftijd',
  '/beheer/spelers/kwaliteit/rugnummers',
  '/beheer/spelers/kwaliteit/schrijfwijzen',
  '/beheer/spelers/kwaliteit/plaatsen',
  '/beheer/berichten',
  '/beheer/berichten/mail/[nummer]',
  '/beheer/inloggen',
  '/beheer/inloggen/bevestigen',
  '/beheer/inloggen/verstuurd',
  '/contact/verstuurd',
  // The form Help mee and its confirmation (#2537): never indexed.
  '/meehelpen',
  '/meehelpen/verstuurd',
  // The pages of the accounts of supporters, which say noindex.
  '/fans/aanmelden',
  '/fans/aanmelden/bevestigen',
  '/fans/aanmelden/verstuurd',
  '/fans/geblokkeerd',
  '/fans/herinnering/uitzetten',
  '/fans/inloggen',
  '/fans/inloggen/bevestigen',
  '/fans/inloggen/verstuurd',
  '/fans/mijn-account',
  '/fans/mijn-account/e-mailadres',
  '/fans/mijn-account/e-mailadres/bevestigen',
  '/fans/mijn-account/e-mailadres/verstuurd',
  '/fans/mijn-account/gegevens',
  '/fans/mijn-account/opgeheven',
  '/fans/mijn-account/opheffen',
  '/fans/mijn-account/opheffen/zeker',
  '/fans/mijn-account/schermnaam',
  '/fans/fjouwer',
  '/fans/fjouwer/eerdere-wedstrijden',
  '/fans/fjouwer/stand',
  '/fans/foarsizzing',
  '/fans/foarsizzing/je-voorspellingen',
  '/fans/foarsizzing/stand',
  '/fans/utblinker',
  '/fans/utblinker/van-het-jaar',
  // One page for every month of the Fankwis: the sitemap lists them from the database.
  '/fans/fankwis/[maand]',
  // A page of results has no use in a search engine, and says noindex.
  '/nieuws/zoeken',
  // The same for the search for a player.
  '/spelers/zoeken',
  // And for the search for a match.
  '/wedstrijden/zoeken',
  // One page for every published article: the sitemap lists them from the database.
  '/redactie/[slug]',
  // One page for every club we played: the sitemap lists them from the database.
  '/tegenstanders/[club]',
  // One page of scorers for every club we played five times or more (the clubs with the card).
  '/tegenstanders/[club]/doelpuntenmakers',
  '/tegenstanders/[club]/uitslagen',
  // Verloop of a season that is over: only the current season, /wedstrijden/verloop, is listed.
  '/wedstrijden/verloop/[seizoen]',
  // The same for Resultaten: only the current season, /wedstrijden/resultaten, is listed.
  '/wedstrijden/resultaten/[seizoen]',
  // The same for Doelpunten and Rondom.
  '/wedstrijden/doelpunten/[seizoen]',
  '/wedstrijden/rondom/[seizoen]',
  // The same for the players of a season that is over: only /spelers is listed. The same route
  // is the page of each player, which the sitemap lists from the database.
  '/spelers/[seizoen]',
  // The same for Doelpunten and Speeltijd of the players: only the current season is listed.
  '/spelers/doelpunten/[seizoen]',
  '/spelers/speeltijd/[seizoen]',
  '/spelers/speeltijd/[seizoen]/alle-spelers',
  // The matches of a season that is over: only the current season, /wedstrijden, is listed.
  '/wedstrijden/[seizoen]',
  // One page for every match with a record that is klaar: the sitemap lists them from the
  // database.
  '/wedstrijden/[seizoen]/[wedstrijd]',
]

/**
 * The path of every page.tsx under src/app, such as '/bronnen'. The homepage is '/'. A folder
 * that starts with @ is a slot of the layout (such as @shortcuts, the bar under the header),
 * not a page of its own, so it is left out.
 */
function pagePaths() {
  return readdirSync(import.meta.dirname, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name === 'page.tsx')
    .map((entry) => entry.parentPath.slice(import.meta.dirname.length).replaceAll('\\', '/'))
    .filter((folder) => !folder.split('/').some((part) => part.startsWith('@')))
    .map((folder) => (folder === '' ? '/' : folder))
}

beforeEach(() => {
  // The tests below count every page of the list, the page Fans too.
  loadArchive.mockReset()
  loadArchive.mockResolvedValue([])
  getPublishedArticles.mockReset()
  getPublishedArticles.mockResolvedValue([])
  getAllMatches.mockReset()
  getAllMatches.mockResolvedValue([])
  getClubRecords.mockReset()
  getClubRecords.mockResolvedValue([])
  getAllRecordAddresses.mockReset()
  getAllRecordAddresses.mockResolvedValue([])
  getPlayerSlugs.mockReset()
  getPlayerSlugs.mockResolvedValue([])
  const lists = [getPlayerGoalSlugs, getPlayerAssistSlugs, getPlayerCardSlugs, getPlayerCleanSheetSlugs]

  for (const slugs of [...lists, getPlayerRatingSlugs]) {
    slugs.mockReset()
    slugs.mockResolvedValue([])
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('sitemap', () => {
  it.each([
    ['local', 'http://localhost:3000'],
    ['acceptance', 'https://acc.sc.heerenveen.org'],
    ['production', 'https://sc.heerenveen.org'],
  ])('lists the pages with the address of %s, and nothing else', async (siteEnv, origin) => {
    vi.stubEnv('SITE_ENV', siteEnv)

    expect(await sitemap()).toEqual(pages.map(({ path }) => ({ url: `${origin}${path}` })))
  })

  it('has the page with the rules of each game, and not the old page with all of them', async () => {
    vi.stubEnv('SITE_ENV', 'production')

    const urls = (await sitemap()).map(({ url }) => url)

    for (const game of ['foarsizzing', 'utblinker', 'fjouwer', 'fan-e-tribune']) {
      expect(urls).toContain(`https://sc.heerenveen.org/fans/${game}/spelregels`)
    }

    expect(urls).not.toContain('https://sc.heerenveen.org/fans/spelregels')
  })

  it('lists the archive of the Fankwis and each of its months', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    loadArchive.mockResolvedValue([
      { month: 5, year: 2003 },
      { month: 12, year: 2001 },
    ])

    const urls = (await sitemap()).map(({ url }) => url)

    expect(urls).toContain('https://sc.heerenveen.org/fans/fankwis')
    expect(urls.slice(-2)).toEqual([
      'https://sc.heerenveen.org/fans/fankwis/2003-05',
      'https://sc.heerenveen.org/fans/fankwis/2001-12',
    ])
  })

  it('still lists the pages, and says why in the log, when the database cannot give the Fankwis', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    loadArchive.mockRejectedValue(new Error('no database'))
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(await sitemap()).toEqual(pages.map(({ path }) => ({ url: `https://sc.heerenveen.org${path}` })))
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Could not read the Fankwis for the sitemap'))
  })

  it('has no address with a query, such as `/nieuws?pagina=2`', async () => {
    vi.stubEnv('SITE_ENV', 'local')

    expect((await sitemap()).filter(({ url }) => url.includes('?'))).toEqual([])
  })

  it('lists a published article with its address and nothing else', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    getPublishedArticles.mockResolvedValue([{ slug: 'dit-zijn-wij' }, { slug: 'eerder' }])

    expect((await sitemap()).slice(pages.length)).toEqual([
      { url: 'https://sc.heerenveen.org/redactie/dit-zijn-wij' },
      { url: 'https://sc.heerenveen.org/redactie/eerder' },
    ])
  })

  it('lists the page of each club we played, A to Z as the query gives them, and nothing else', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    getClubRecords.mockResolvedValue([{ slug: 'ado-den-haag' }, { slug: 'fc-groningen' }])

    expect(await sitemap()).toEqual([
      ...pages.map(({ path }) => ({ url: `https://sc.heerenveen.org${path}` })),
      { url: 'https://sc.heerenveen.org/tegenstanders/ado-den-haag' },
      { url: 'https://sc.heerenveen.org/tegenstanders/fc-groningen' },
    ])
    expect(getClubRecords).toHaveBeenCalledWith('all')
  })

  it('lists the page with every score of a club only when its card of scores is long', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    const played = (clubSlug: string, matches: number) =>
      Array.from({ length: matches }, (_, index) => ({
        clubSlug,
        goalsAgainst: 0,
        goalsFor: index + 1,
        status: 'played',
      }))
    getAllMatches.mockResolvedValue([...played('ado-den-haag', 12), ...played('fc-twente', 13)])

    expect((await sitemap()).slice(pages.length)).toEqual([
      { url: 'https://sc.heerenveen.org/tegenstanders/fc-twente/uitslagen' },
    ])
  })

  it('lists the page of scorers of a club only from five played matches, the same minimum as the card', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    getClubRecords.mockResolvedValue([
      { played: 4, slug: 'ado-den-haag' },
      { played: 5, slug: 'fc-groningen' },
      { played: 30, slug: 'fc-twente' },
    ])

    expect((await sitemap()).slice(pages.length)).toEqual([
      { url: 'https://sc.heerenveen.org/tegenstanders/ado-den-haag' },
      { url: 'https://sc.heerenveen.org/tegenstanders/fc-groningen' },
      { url: 'https://sc.heerenveen.org/tegenstanders/fc-groningen/doelpuntenmakers' },
      { url: 'https://sc.heerenveen.org/tegenstanders/fc-twente' },
      { url: 'https://sc.heerenveen.org/tegenstanders/fc-twente/doelpuntenmakers' },
    ])
  })

  it('lists the page of each match that has one, as the address and nothing else', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    getAllRecordAddresses.mockResolvedValue([
      '/wedstrijden/2026-27/2026-10-24-testdorp-fc',
      '/wedstrijden/2025-26/2025-11-01-fc-twente',
    ])

    expect((await sitemap()).slice(pages.length)).toEqual([
      { url: 'https://sc.heerenveen.org/wedstrijden/2026-27/2026-10-24-testdorp-fc' },
      { url: 'https://sc.heerenveen.org/wedstrijden/2025-26/2025-11-01-fc-twente' },
    ])
  })

  it('lists the page of each player of ours, at his address of now', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    getPlayerSlugs.mockResolvedValue(['jan-de-vries', 'jan-jansen-1975'])

    expect((await sitemap()).slice(pages.length)).toEqual([
      { url: 'https://sc.heerenveen.org/spelers/jan-de-vries' },
      { url: 'https://sc.heerenveen.org/spelers/jan-jansen-1975' },
    ])
  })

  it('lists each list page of each player who has one', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    getPlayerGoalSlugs.mockResolvedValue(['jan-de-vries'])
    getPlayerAssistSlugs.mockResolvedValue(['piet-pietersen'])
    getPlayerCardSlugs.mockResolvedValue(['jan-de-vries'])
    getPlayerCleanSheetSlugs.mockResolvedValue(['kees-keeper'])
    getPlayerRatingSlugs.mockResolvedValue(['jan-de-vries'])

    expect((await sitemap()).slice(pages.length)).toEqual([
      { url: 'https://sc.heerenveen.org/spelers/jan-de-vries/doelpunten' },
      { url: 'https://sc.heerenveen.org/spelers/piet-pietersen/assists' },
      { url: 'https://sc.heerenveen.org/spelers/jan-de-vries/kaarten' },
      { url: 'https://sc.heerenveen.org/spelers/kees-keeper/de-nul' },
      { url: 'https://sc.heerenveen.org/spelers/jan-de-vries/cijfers' },
    ])
  })

  it('goes on with the other lists when one of them cannot be read', async () => {
    vi.stubEnv('SITE_ENV', 'production')
    getPlayerAssistSlugs.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'))
    getPlayerCardSlugs.mockResolvedValue(['jan-de-vries'])
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect((await sitemap()).slice(pages.length)).toEqual([
      { url: 'https://sc.heerenveen.org/spelers/jan-de-vries/kaarten' },
    ])
    expect(error).toHaveBeenCalledWith(expect.stringContaining('the players with assists'))
  })

  it('still lists the pages, and says why in the log, when the database cannot give the players', async () => {
    vi.stubEnv('SITE_ENV', 'local')
    getPlayerSlugs.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'))

    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(await sitemap()).toEqual(pages.map(({ path }) => ({ url: `http://localhost:3000${path}` })))
    expect(error).toHaveBeenCalledWith(
      'Could not read the players for the sitemap: connect ECONNREFUSED 127.0.0.1:3306',
    )
  })

  it('still lists the pages, and says why in the log, when the database cannot give the matches', async () => {
    vi.stubEnv('SITE_ENV', 'local')
    getAllRecordAddresses.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'))

    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(await sitemap()).toEqual(pages.map(({ path }) => ({ url: `http://localhost:3000${path}` })))
    expect(error).toHaveBeenCalledWith(
      'Could not read the match records for the sitemap: connect ECONNREFUSED 127.0.0.1:3306',
    )
  })

  it('still lists the pages, and says why in the log, when the database cannot give the clubs', async () => {
    vi.stubEnv('SITE_ENV', 'local')
    getClubRecords.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'))

    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(await sitemap()).toEqual(pages.map(({ path }) => ({ url: `http://localhost:3000${path}` })))
    expect(error).toHaveBeenCalledWith('Could not read the clubs for the sitemap: connect ECONNREFUSED 127.0.0.1:3306')
  })

  it('still lists the pages, and says why in the log, when the database cannot give the articles', async () => {
    vi.stubEnv('SITE_ENV', 'local')
    getPublishedArticles.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'))

    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(await sitemap()).toEqual(pages.map(({ path }) => ({ url: `http://localhost:3000${path}` })))
    expect(error).toHaveBeenCalledWith(
      'Could not read the articles for the sitemap: connect ECONNREFUSED 127.0.0.1:3306',
    )
  })

  it('has every page.tsx of the app, or names it as an exception', () => {
    const listed = pages.map(({ path }) => String(path))
    const missing = pagePaths().filter((path) => !listed.includes(path) && !notInSitemap.includes(path))

    expect(missing, 'add the page to pages.ts, or to notInSitemap in this test').toEqual([])
  })

  it('lists only pages that exist, and no exception that is in the list too', () => {
    const existing = pagePaths()

    expect(pages.map(({ path }) => String(path)).filter((path) => !existing.includes(path))).toEqual([])
    expect(notInSitemap.filter((path) => !existing.includes(path))).toEqual([])
    expect(notInSitemap.filter((path) => pages.some((page) => page.path === path))).toEqual([])
  })
})

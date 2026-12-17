import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMatchSeasons } from '#src/matches'
import { type ClubPage, getClubNews, getClubPage, getClubPlaces, getSourcePages } from '#src/opponents'
import { beker, matchSeasons, sourcePages, testclub } from '#src/test-opponents'
import { withoutIcons } from '#src/without-icons'

import ClubOpponentPage from '../page'
import Route, { generateMetadata } from './page'

vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getEditedMatches: () => Promise.resolve(false),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getClubNews: vi.fn(),
  getClubPage: vi.fn(),
  getClubPlaces: vi.fn(),
  getSourcePages: vi.fn(),
}))

type Params = Record<string, string | string[]>

const render = async (slug = 'testclub', searchParams: Params = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      await Route({ params: Promise.resolve({ club: slug }), searchParams: Promise.resolve(searchParams) }),
    ),
  )

const renderClub = async (searchParams: Params = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      await ClubOpponentPage({
        params: Promise.resolve({ club: 'testclub' }),
        searchParams: Promise.resolve(searchParams),
      }),
    ),
  )

const plain = (html: string) =>
  html
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

/** The names of the players in the table, a row each, as the row headers have them. */
const namesOf = (html: string) =>
  [...html.matchAll(/<th scope="row">(.*?)<\/th>/gs)].map(([, name]) => plain(name ?? ''))

/** The places in the first column, as a screen reader hears them ("gedeeld 2" if shared). */
const placesOf = (html: string) =>
  [...html.matchAll(/<td class="hf-numeric hf-rank[^"]*">(.*?)<\/td>/gs)].map(([, place]) =>
    plain(place ?? '').replace('⋮ ', ''),
  )

// The matches of testclub: the cup tie (a goal of the opponent), the league match 3–0 and three
// league matches without a scorer. The 3–0 gets seven scorers: A scored six goals, B five, C
// four, D three, E two, and F and G one each, so the places are 1 to 5 and then 6 twice.
const [cup, scored, ...others] = testclub.matches
const scoring = (players: Record<string, number>): ClubPage => {
  const goals = Object.entries(players).flatMap(([player, count]) =>
    Array.from({ length: count }, (_, index) => ({
      ...scored!.goals[0]!,
      minute: index + 1,
      penalty: false,
      player,
    })),
  )

  return { ...testclub, matches: [cup!, { ...scored!, goals }, ...others] }
}
const many = scoring({ A: 6, B: 5, C: 4, D: 3, E: 2, F: 1, G: 1 })

const gone = (digest: string) => expect.objectContaining({ digest: expect.stringContaining(digest) })

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getClubPage).mockReset()
  vi.mocked(getClubPage).mockImplementation((slug) => Promise.resolve({ 'beker-united': beker, testclub: many }[slug]))
  vi.mocked(getClubNews).mockReset()
  vi.mocked(getClubNews).mockResolvedValue([])
  vi.mocked(getClubPlaces).mockReset()
  vi.mocked(getClubPlaces).mockResolvedValue([])
  vi.mocked(getMatchSeasons).mockReset()
  vi.mocked(getMatchSeasons).mockResolvedValue(matchSeasons)
  vi.mocked(getSourcePages).mockReset()
  vi.mocked(getSourcePages).mockResolvedValue(sourcePages)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page Doelpuntenmakers tegen a club', () => {
  it('has one heading, the line under it, and a link back before the heading, to the card of the club', async () => {
    const html = await render()

    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toContain('>Doelpuntenmakers tegen Testclub</h1>')
    expect(plain(html)).toContain('7 spelers scoorden tegen Testclub, in alle competities.')
    expect(html.indexOf('href="/tegenstanders/testclub#doelpuntenmakers"')).toBeLessThan(html.indexOf('<h1'))
    expect(plain(html.slice(html.lastIndexOf('<a', html.indexOf('#doelpuntenmakers')))).startsWith('Testclub')).toBe(
      true,
    )
  })

  it('has a row for each player who scored, with a place that players with the same goals share', async () => {
    const html = await render()

    expect(namesOf(html)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G'])
    expect(placesOf(html)).toEqual(['1', '2', '3', '4', '5', '6', 'gedeeld 6'])
    expect(html).toMatch(/<caption class="hf-visually-hidden">Doelpuntenmakers van sc Heerenveen tegen Testclub, in /)
  })

  it('has the same top as the card on the page of the club', async () => {
    const card = await renderClub()
    const cardTable = card.slice(card.indexOf('id="doelpuntenmakers"'))
    const topOfPage = namesOf(await render()).slice(0, 5)

    // The card's table has the top 5; the page has those and the two who share the sixth.
    expect(plain(cardTable)).toContain('De top 5 van 7 spelers die scoorden')
    expect(topOfPage).toEqual(['A', 'B', 'C', 'D', 'E'])
    expect(namesOf(cardTable.slice(cardTable.indexOf('<table')))).toEqual(['A', 'B', 'C', 'D', 'E'])
    expect(cardTable).toContain('href="/tegenstanders/testclub/doelpuntenmakers"')
    expect(plain(cardTable)).toContain('Alle 7 spelers die tegen Testclub scoorden')
  })

  it('counts a goal as often as the card does: not an own goal of an opponent, not a goal of the opponent', async () => {
    const goals = scored!.goals
    const noisy: ClubPage = {
      ...many,
      matches: many.matches.map((match) =>
        match.id === scored!.id
          ? {
              ...match,
              goals: [
                ...match.goals,
                { ...goals[0]!, ours: true, ownGoal: true, player: 'Eigen' },
                { ...goals[0]!, ours: false, player: 'Tegen' },
              ],
            }
          : match,
      ),
    }

    vi.mocked(getClubPage).mockResolvedValue(noisy)

    expect(namesOf(await render())).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G'])
  })

  it('says how many matches have their scorers missing', async () => {
    expect(plain(await render())).toContain('Van 3 van de 5 wedstrijden kennen we de doelpuntenmakers niet.')
  })

  it('has the choice of competition, which counts the matches of the choice and is kept in the links', async () => {
    const html = await render('testclub', { competitie: 'eredivisie' })

    expect(plain(html)).toContain('7 spelers scoorden tegen Testclub, in de Eredivisie.')
    expect(html).toContain('href="/tegenstanders/testclub?competitie=eredivisie#doelpuntenmakers"')
    expect(html).toContain('Doelpuntenmakers van sc Heerenveen tegen Testclub, in de Eredivisie')
    expect(html).toMatch(/href="\/tegenstanders\/testclub\/doelpuntenmakers"/)
    expect(namesOf(html)).toHaveLength(7)
  })

  it('counts the cup alone with its own scorers, and names one player in the singular', async () => {
    const cupScorer = { ...scored!.goals[0]!, penalty: false, player: 'Beker' }

    vi.mocked(getClubPage).mockResolvedValue({
      ...many,
      matches: many.matches.map((match) => (match.id === cup!.id ? { ...match, goals: [cupScorer] } : match)),
    })

    const html = await render('testclub', { competitie: 'beker' })

    expect(namesOf(html)).toEqual(['Beker'])
    expect(plain(html)).toContain('1 speler scoorde tegen Testclub, in de KNVB Beker en de Johan Cruijff Schaal.')
  })

  it('keeps the link back and the choice, and says there are no scorers, when the choice has none', async () => {
    const silent: ClubPage = { ...many, matches: many.matches.map((match) => ({ ...match, goals: [] })) }

    vi.mocked(getClubPage).mockResolvedValue(silent)

    const html = await render('testclub', { competitie: 'eredivisie' })

    expect(plain(html)).toContain('We hebben geen doelpuntenmakers van deze wedstrijden.')
    expect(html).not.toContain('<table')
    expect(html).not.toContain('spelers scoorden')
    expect(html).toContain('href="/tegenstanders/testclub?competitie=eredivisie#doelpuntenmakers"')
    expect(html).toContain('Doelpuntenmakers tegen Testclub</h1>')
  })

  it('has the credit of the sources', async () => {
    expect(await render()).toContain('Wikipedia')
  })

  it('is "niet gevonden" for a slug no club has, and for a club without the card', async () => {
    await expect(render('bestaat-niet')).rejects.toEqual(gone('404'))
    // Beker United has one played match, so its page has no card Doelpuntenmakers.
    await expect(render('beker-united')).rejects.toEqual(gone('404'))
    vi.mocked(getClubPage).mockResolvedValue({ ...many, matches: many.matches.slice(0, 4) })
    await expect(render()).rejects.toEqual(gone('404'))
  })

  it.each(['onzin', '', 'Eredivisie'])('is "niet gevonden" for the unknown choice %j', async (competitie) => {
    await expect(render('testclub', { competitie })).rejects.toEqual(gone('404'))
  })

  it('is "niet gevonden" for a choice given twice', async () => {
    await expect(render('testclub', { competitie: ['eredivisie', 'eredivisie'] })).rejects.toEqual(gone('404'))
  })

  it('shows the error page, and says why in the log, when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getClubPage).mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'))

    expect(await render()).toContain('Er ging iets mis')
    expect(error).toHaveBeenCalledWith(
      'Could not read the opponent testclub for /tegenstanders: connect ECONNREFUSED 127.0.0.1:3306',
    )
  })

  it('has the title, a description that names the source, and the canonical address', async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ club: 'testclub' }) })

    expect(metadata).toMatchObject({
      alternates: { canonical: 'https://sc.heerenveen.org/tegenstanders/testclub/doelpuntenmakers' },
      title: 'Doelpuntenmakers tegen Testclub',
    })
    expect(metadata.description).toMatch(/Testclub scoorde.*bron erbij: /u)
  })

  it('has no metadata of its own for a page that is not found, and noindex for one that failed', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ club: 'bestaat-niet' }) })).toEqual({})
    expect(await generateMetadata({ params: Promise.resolve({ club: 'beker-united' }) })).toEqual({})

    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(getClubPage).mockRejectedValue(new Error('no database'))

    expect(await generateMetadata({ params: Promise.resolve({ club: 'testclub' }) })).toMatchObject({
      robots: { index: false },
    })
  })
})

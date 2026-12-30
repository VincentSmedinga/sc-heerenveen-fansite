import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AllMatch } from '#src/matches'

import { matchPageKey } from '#src/match-pages'
import { getAllMatches, getEditedMatches, getMatchSeasons } from '#src/matches'
import { getSourcePages } from '#src/opponents'
import { getMatchPages } from '#src/record-data'
import { earlierResults } from '#src/test-results'
import { withoutIcons } from '#src/without-icons'

import CupRoute, { generateMetadata } from './page'

// Only the queries are replaced: the page and its counting are the real ones.
vi.mock('#src/matches', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAllMatches: vi.fn(),
  getEditedMatches: vi.fn(),
  getMatchSeasons: vi.fn(),
}))
vi.mock('#src/opponents', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSourcePages: vi.fn(),
}))
vi.mock('#src/record-data', () => ({ getMatchPages: vi.fn() }))

const [league, draw, cupDefeatOf2025] = earlierResults as [AllMatch, AllMatch, AllMatch]

// The club of the defeat in the cup of 2025/26 is the club of the lost final of 2000/01 too.
const cupDefeat: AllMatch = { ...cupDefeatOf2025, clubName: 'Voorbeeld United', clubSlug: 'voorbeeld-united' }

const european = (opponent: string, opponentCountry: null | string, matchDate: string): AllMatch => ({
  ...league,
  competition: 'UEFA Cup',
  matchDate,
  opponent,
  opponentCountry,
  season: '2001/02',
})

// The three matches of 2025/26, two cup finals of 2001/02, one won after a shoot-out and one
// lost, and three European matches, against clubs of one country and of an unknown one.
const matches: AllMatch[] = [
  {
    ...cupDefeat,
    goalsAgainst: 1,
    goalsFor: 1,
    matchDate: '2002-05-01',
    penaltiesAgainst: 3,
    penaltiesFor: 4,
    round: 'Finale',
    season: '2001/02',
  },
  { ...cupDefeat, matchDate: '2001-05-01', round: 'Finale', season: '2000/01' },
  european('Beispiel FC', 'DE', '2001-09-13'),
  european('Muster 04', 'DE', '2001-09-27'),
  european('Onbekende Club', null, '2001-10-25'),
  league,
  draw,
  cupDefeat,
]

const render = async () => withoutIcons(renderToStaticMarkup(await CupRoute()))

const headingsOf = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*?(?: id="([^"]+)")?>/g)].map(([, level, id]) => `${level} ${id ?? ''}`)

const keyFiguresOf = (html: string) =>
  [...(html.match(/<ul aria-label="Kerngetallen".*?<\/ul>/s)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
    ([, item]) => item?.replaceAll(/<[^>]*>/g, ''),
  )

const cardOf = (html: string, id: string) => {
  const from = html.indexOf(`id="${id}"`)

  return html.slice(from, html.indexOf('</section>', from))
}

const sectionsOf = (html: string) =>
  [...html.matchAll(/<section class="hf-page-section" style="[^"]+" aria-label="([^"]+)">/g)].map(([, label]) => label)

const rowLinksOf = (card: string) => [...card.matchAll(/<th scope="row"><a href="([^"]+)"/g)].map(([, href]) => href)

const allHeadings = ['1 ', '2 per-seizoen', '2 hoe-ver-we-kwamen', '2 uitgeschakeld-door', '2 beslissing']

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  vi.stubEnv('SITE_ENV', 'production')
  vi.mocked(getAllMatches).mockResolvedValue(matches)
  vi.mocked(getEditedMatches).mockResolvedValue(false)
  vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2001/02', '2000/01'])
  vi.mocked(getMatchPages).mockResolvedValue(new Map())
  vi.mocked(getSourcePages).mockResolvedValue([
    { kind: 'results', language: 'nl', readAt: new Date('2026-10-23T10:00:00Z'), season: '2025/26', title: 'x' },
  ] as never)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('the page /wedstrijden/beker', () => {
  it('has Beker as its only h1, and Per seizoen and the three cards of the narrow column as h2', async () => {
    const html = await render()

    expect(headingsOf(html)).toEqual(allHeadings)
    expect(html).toContain('<h1 class="hf-heading-1">Beker</h1>')
    expect(html).not.toContain('Op deze pagina')
  })

  it('has Per seizoen in the wide column, and the other three cards in the narrow one', async () => {
    const html = await render()

    expect(sectionsOf(html)).toEqual(['De beker', 'Meer over de beker'])
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-side)')
    expect(html).toContain('&quot;main side&quot;')
    expect(html.indexOf('aria-label="Meer over de beker"')).toBeLessThan(html.indexOf('id="hoe-ver-we-kwamen"'))
    expect(html.indexOf('id="hoe-ver-we-kwamen"')).toBeLessThan(html.indexOf('id="uitgeschakeld-door"'))
    expect(html.indexOf('id="uitgeschakeld-door"')).toBeLessThan(html.indexOf('id="beslissing"'))
    expect(html).not.toContain('id="per-competitie"')
    expect(html).not.toContain('id="europa-per')
  })

  it('counts the seasons by the same last round as Per seizoen', async () => {
    // 2001/02 and 2000/01 end in a final, won and lost, and 2025/26 in the Tweede ronde.
    const card = cardOf(await render(), 'hoe-ver-we-kwamen')
    const rows = [...card.matchAll(/<tr><th scope="row">(.*?)<\/th><td[^>]*>(.*?)<\/td><\/tr>/gs)]

    // Each word of a round stands in its own element, so it never breaks.
    expect(rows.map(([, round, seasons]) => `${round!.replaceAll(/<[^>]*>/g, '')} ${seasons}`)).toEqual([
      'Finale 2',
      'Eerder 1',
    ])
  })

  it('counts the club that put us out of the cup in the seasons of Hoe ver we kwamen, without the cup we won', async () => {
    // The lost final of 2000/01 and the Tweede ronde of 2025/26; 2001/02 we won.
    const card = cardOf(await render(), 'uitgeschakeld-door')

    expect(card).toMatch(
      /<tr><th scope="row"><a href="\/tegenstanders\/voorbeeld-united">Voorbeeld United<\/a><\/th><td[^>]*>2<\/td><\/tr>/,
    )
    expect(card).not.toContain('Eén keer')
  })

  it('says in Per seizoen only the round we went out in', async () => {
    const card = cardOf(await render(), 'per-seizoen')
    const rounds = [...card.matchAll(/<\/th><td>(.*?)<\/td>/g)].map(([, round]) => round)

    expect(rounds).toEqual(['Tweede ronde', 'Gewonnen', 'Finale'])
    expect(card).not.toMatch(/Uitgeschakeld in de|Verloren in de/)
    expect(card).toContain('>n.s. na strafschoppen</span></span></p>')
  })

  it('counts how every cup match ended, a shoot-out won as a win, and keeps a row of 0', async () => {
    // The final of 2001/02 won after a shoot-out, the lost final of 2000/01 and the defeat of
    // 2025/26 in 90 minutes; the league matches do not count.
    const card = cardOf(await render(), 'beslissing')
    const rows = [...card.matchAll(/<tr><th scope="row">([^<]+)<\/th>((?:<td[^>]*>\d+<\/td>){4})<\/tr>/g)]

    expect(rows.map(([, label, cells]) => `${label} ${cells?.replaceAll(/<[^>]*>/g, ' ').trim()}`)).toEqual([
      'In 90 minuten 2  0  0  2',
      'Na verlenging 0  0  0  0',
      'Na strafschoppen 1  1  0  0',
    ])
  })

  it('has only Beslissing in the narrow column while no season of the cup has ended', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      league,
      { ...cupDefeat, goalsAgainst: 0, goalsFor: 2, round: 'Eerste ronde', season: '2026/27' },
    ])

    const html = await render()

    expect(sectionsOf(html)).toEqual(['De beker', 'Meer over de beker'])
    expect(html).not.toContain('id="hoe-ver-we-kwamen"')
    expect(html).not.toContain('id="uitgeschakeld-door"')
    expect(html).toContain('id="beslissing"')
  })

  it('leaves the narrow column out while the cup has no played match', async () => {
    vi.mocked(getAllMatches).mockResolvedValue([
      league,
      {
        ...cupDefeat,
        goalsAgainst: null,
        goalsFor: null,
        round: 'Eerste ronde',
        season: '2026/27',
        status: 'scheduled',
      },
    ])

    const html = await render()

    expect(sectionsOf(html)).toEqual(['De beker'])
    expect(html).toContain('&quot;main .&quot;')
    expect(html).not.toContain('id="beslissing"')
  })

  it('has a season picker with all seasons and the cup seasons, and no switch of competitions', async () => {
    const html = await render()

    expect(html).toContain('action="/wedstrijden/beker/kies"')
    expect([...html.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(([, label]) => label)).toEqual([
      'Alle seizoenen',
      '2025/26',
      '2001/02',
      '2000/01',
    ])
    expect(html).toMatch(/<option value="alle" selected="">/)
    expect(html).not.toContain('Welke wedstrijden')
  })

  it('has the cup matches and the cup wins since the first season, and nothing of Europe', async () => {
    expect(keyFiguresOf(await render())).toEqual([
      '3 wedstrijden in de beker, gespeeld sinds 2000/01',
      '1 keer de beker gewonnen, de gewonnen finales sinds 2000/01',
    ])
  })

  it('has the seasons of the cup, with the last match linked to its page, and the seasons without one', async () => {
    const final = matches[0]!

    vi.mocked(getMatchPages).mockResolvedValue(
      new Map([[matchPageKey(final), { href: '/wedstrijden/2001-02/finale', live: false, preview: false }]]),
    )

    const card = cardOf(await render(), 'per-seizoen')

    expect(rowLinksOf(card)).toEqual([
      '/wedstrijden/beker/2025-26',
      '/wedstrijden/beker/2001-02',
      '/wedstrijden/beker/2000-01',
    ])
    expect(card).toContain('href="/wedstrijden/2001-02/finale"')
    // The pages are asked for the last match of each season.
    expect(vi.mocked(getMatchPages).mock.calls[0]?.[0].map(({ season }) => season)).toEqual([
      '2025/26',
      '2001/02',
      '2000/01',
    ])
    // The current season has no match of the cup yet, so the sentence does not name it.
    expect(card).not.toContain('geen bekerwedstrijden')
  })

  it('says which earlier seasons have no cup match', async () => {
    vi.mocked(getMatchSeasons).mockResolvedValue(['2026/27', '2025/26', '2010/11', '2001/02', '2000/01'])

    expect(cardOf(await render(), 'per-seizoen')).toContain('Van 2010/11 hebben we geen bekerwedstrijden.')
  })

  it('credits Wikipedia', async () => {
    expect(await render()).toContain('Wikipedia')
  })

  it('has a sentence in place of the figures and the card without a cup match', async () => {
    vi.mocked(getAllMatches).mockResolvedValue(matches.filter((match) => match.competition !== 'KNVB Beker'))

    const html = await render()

    expect(html).toContain('We hebben nog geen bekerwedstrijden.')
    expect(html).toContain('<h1 class="hf-heading-1">Beker</h1>')
    expect(html).not.toContain('<h2')
    expect(html).not.toContain('Kerngetallen')
  })

  it('shows the error page when the database cannot be read', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    vi.mocked(getAllMatches).mockRejectedValue(new Error('down'))

    const html = await render()

    expect(html).toContain('Er ging iets mis')
    expect(html).toContain('href="/wedstrijden/beker"')
    expect(error).toHaveBeenCalledWith('Could not read the matches of all seasons for /wedstrijden/beker: down')
    expect(await generateMetadata()).toMatchObject({ robots: { index: false } })
  })

  it('has a title and a description of its own', async () => {
    const metadata = await generateMetadata()

    expect(metadata.title).toBe('KNVB Beker sinds 1990/91')
    expect(metadata.description).toContain('KNVB Beker')
    expect(metadata.alternates?.canonical).toBe('https://sc.heerenveen.org/wedstrijden/beker')
  })
})

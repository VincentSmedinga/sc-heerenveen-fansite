import type { ReactElement } from 'react'

import { seasonOf } from '@fansite/db/season'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import Shortcuts from '#src/app/@shortcuts/beheer/page'
import { expectShortcuts } from '#src/expect-shortcuts'

import ConfirmPage, { metadata as confirmMetadata } from './inloggen/bevestigen/page'
import LoginPage, { metadata as loginMetadata } from './inloggen/page'
import SentPage, { metadata as sentMetadata } from './inloggen/verstuurd/page'
import AdminPage, { metadata as adminMetadata } from './page'

const {
  countClubsWithoutCountry,
  countFanStories,
  countHeldChanges,
  countOpenReaderMessages,
  countRecordsToCheck,
  countWaitingDifferences,
  countWaitingFieldDifferences,
  countWaitingStatDifferences,
  findSession,
  loginLinkWorks,
  readMatchGaps,
  readPersonGaps,
  readStadiumGaps,
  readStartWork,
  requireRole,
  sessionToken,
} = vi.hoisted(() => ({
  countClubsWithoutCountry: vi.fn(),
  countFanStories: vi.fn(),
  countHeldChanges: vi.fn(),
  countOpenReaderMessages: vi.fn(),
  countRecordsToCheck: vi.fn(),
  countWaitingDifferences: vi.fn(),
  countWaitingFieldDifferences: vi.fn(),
  countWaitingStatDifferences: vi.fn(),
  findSession: vi.fn(),
  loginLinkWorks: vi.fn(),
  readMatchGaps: vi.fn(),
  readPersonGaps: vi.fn(),
  readStadiumGaps: vi.fn(),
  readStartWork: vi.fn(),
  requireRole: vi.fn(),
  sessionToken: vi.fn(),
}))

/** The count of differences: those with Wikipedia, and those of the archive of the Fansite. */
const waitingWith = (
  wikipedia: { seasons: string[]; total: number },
  fansite: { seasons: string[]; total: number } = { seasons: [], total: 0 },
) => ({ fansite, wikipedia })

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/beheer/club-country', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  countClubsWithoutCountry,
}))
vi.mock('#src/beheer/fan-stories', () => ({ countFanStories }))
vi.mock('#src/beheer/match-entries', () => ({
  countHeldChanges,
  countWaitingDifferences,
}))
vi.mock('#src/beheer/match-records', () => ({ countRecordsToCheck }))
vi.mock('@fansite/db/player-field-differences', () => ({ countWaitingFieldDifferences }))
vi.mock('@fansite/db/player-stat-differences', () => ({ countWaitingStatDifferences }))
vi.mock('#src/beheer/person-table', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  readPersonGaps,
}))
vi.mock('#src/beheer/reader-messages', () => ({ countOpenReaderMessages }))
vi.mock('#src/beheer/quality-table', () => ({ readMatchGaps }))
vi.mock('#src/beheer/stadium-quality', () => ({ readStadiumGaps }))
vi.mock('#src/beheer/up-next', () => ({ readStartWork }))
vi.mock('#src/beheer/require-role', () => ({ requireRole, sessionToken }))
vi.mock('#src/beheer/sessions', () => ({ findSession, loginLinkWorks }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

beforeEach(() => {
  countClubsWithoutCountry.mockReset()
  countClubsWithoutCountry.mockResolvedValue({ europe: 0, total: 0 })
  countFanStories.mockReset()
  countFanStories.mockResolvedValue({ wachtend: 0 })
  countOpenReaderMessages.mockReset()
  countOpenReaderMessages.mockResolvedValue(0)
  countHeldChanges.mockReset()
  countHeldChanges.mockResolvedValue({ seasons: [], total: 0 })
  countRecordsToCheck.mockReset()
  countRecordsToCheck.mockResolvedValue({ seasons: [], total: 0 })
  countWaitingDifferences.mockReset()
  countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: [], total: 0 }))
  findSession.mockReset()
  loginLinkWorks.mockReset()
  readMatchGaps.mockReset()
  readMatchGaps.mockResolvedValue([])
  readPersonGaps.mockReset()
  readPersonGaps.mockResolvedValue([])
  readStartWork.mockReset()
  readStartWork.mockResolvedValue({ others: 0 })
  readStadiumGaps.mockReset()
  readStadiumGaps.mockResolvedValue({ total: 0 })
  countWaitingStatDifferences.mockReset()
  countWaitingStatDifferences.mockResolvedValue(new Map())
  countWaitingFieldDifferences.mockReset()
  countWaitingFieldDifferences.mockResolvedValue(new Map())
  requireRole.mockReset()
  sessionToken.mockReset()
  sessionToken.mockResolvedValue(undefined)
})

const currentSeason = seasonOf(new Date())

/** The h1s, h2s and so on of some markup, as text. */
const headings = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*>(.*?)<\/h\1>/g)].map(([, level, text]) => `h${level} ${text}`)

describe('every page of the admin', () => {
  it.each([
    ['the admin', adminMetadata],
    ['the login page', loginMetadata],
    ['the page after the request', sentMetadata],
    ['the page of the link', confirmMetadata],
  ])('tells search engines to stay away from %s', (_name, metadata) => {
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })
})

describe('the admin', () => {
  /** The section Te doen. */
  const todo = (html: string) => (html.match(/<section[^>]*grid-area:todo[\s\S]*?<\/section>/) ?? [])[0] ?? ''
  /** The lines of a list of links: the text of each link and the line under it. */
  const lines = (html: string) =>
    [...html.matchAll(/<li>(.*?)<\/li>/g)].map(([, line]) =>
      (line ?? '').replace(/<\/strong>/, ': ').replace(/<[^>]*>/g, ''),
    )
  /** The cards of the groups, after the section Te doen. */
  const cards = (html: string) => html.slice(html.indexOf('grid-area:main'))
  const hrefs = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map(([, href]) => href)

  const screens = {
    account: ['/beheer/mijn-account'],
    editorial: ['/beheer/artikelen', '/beheer/berichten', '/beheer/fantest', '/beheer/lezerspost'],
    fans: ['/beheer/tribune', '/beheer/supporters'],
    football: [
      '/beheer/wedstrijden',
      '/beheer/spelers',
      '/beheer/clubs',
      '/beheer/stadions',
      '/beheer/scheidsrechters',
      '/beheer/wedstrijden/kwaliteit',
      '/beheer/spelers/kwaliteit/personen',
      '/beheer/stadions/kwaliteit',
      '/beheer/clubs/kwaliteit',
    ],
  }

  it('shows an author one card with his own screens, without groups, Te doen or counts', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', firstName: 'Jelle', role: 'author', userId: 1 })

    const html = renderToStaticMarkup(await AdminPage())

    expect(requireRole).toHaveBeenCalledWith('owner', 'editor', 'author')
    expect(html).toContain('Ingelogd als Jelle (auteur).')
    // Logging out is in the bar of the admin (AdminScreens), on every page.
    expect(html).not.toContain('<button')
    expect(headings(html)).toEqual(['h1 Beheer'])
    expect(lines(html)).toEqual([
      'Artikelen: Je eigen artikelen schrijven en publiceren',
      'Fankwis: De quiz van de maand',
      'Mijn account: Je gegevens',
    ])
    expect(hrefs(html)).toEqual(['/beheer/artikelen', '/beheer/fantest', '/beheer/mijn-account'])
    for (const count of [
      countClubsWithoutCountry,
      countFanStories,
      countHeldChanges,
      countRecordsToCheck,
      countWaitingDifferences,
      countWaitingFieldDifferences,
      countWaitingStatDifferences,
      readMatchGaps,
      readPersonGaps,
      readStadiumGaps,
      readStartWork,
    ]) {
      expect(count).not.toHaveBeenCalled()
    }
  })

  it.each([
    ['editor', screens.account, [], []],
    ['owner', ['/beheer/mijn-account', '/beheer/accounts'], ['h2 Site'], ['/beheer/stand']],
  ])('shows the role %s Te doen and a card for each group of the menu', async (role, account, siteHeading, site) => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', firstName: '', role, userId: 1 })

    const html = renderToStaticMarkup(await AdminPage())

    expect(html).toContain('Ingelogd als jelle@example.org')
    expect(headings(html)).toEqual([
      'h1 Beheer',
      'h2 Te doen',
      'h2 Voetbal',
      'h3 Kwaliteit',
      'h2 Redactie',
      'h2 Fans',
      ...siteHeading,
      'h2 Account',
    ])
    expect(hrefs(cards(html))).toEqual([
      ...screens.football,
      ...screens.editorial,
      ...screens.fans,
      ...site,
      ...account,
    ])
    expect(lines(cards(html))).toContain('Mijn account: Je gegevens en mails')
    expect(lines(cards(html))).toContain('Wedstrijden: Uitslagen, wedstrijdgegevens, citaten')
  })

  it('keeps the card Te doen when nothing waits, also when data is missing', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    readStadiumGaps.mockResolvedValue({ total: 5 })
    countClubsWithoutCountry.mockResolvedValue({ europe: 0, total: 2 })

    const html = renderToStaticMarkup(await AdminPage())

    expect(todo(html)).toContain('Niets te doen. Alles is bij.')
    expect(todo(html)).not.toContain('<a ')
    expect(headings(todo(html))).toEqual(['h2 Te doen'])
  })

  it('says what is missing under Kwaliteit, or that nothing is', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    expect(lines(renderToStaticMarkup(await AdminPage()))).toEqual(
      expect.arrayContaining([
        'Kwaliteit van wedstrijden: Niets ontbreekt',
        'Kwaliteit van personen: Niets ontbreekt',
        'Stadions en clubs: Niets ontbreekt',
        'Clubs zonder land: Niets ontbreekt',
      ]),
    )

    readMatchGaps.mockResolvedValue([
      { gaps: { doelpunten: { sign: '2', total: 2 }, gegevens: { sign: '?', total: 1 } }, id: 1 },
      { gaps: {}, id: 2 },
      { gaps: { uitslag: { sign: '?', total: 1 } }, id: 3 },
    ])
    readPersonGaps.mockResolvedValue([{ gaps: { naam: true }, id: 1 }])
    readStadiumGaps.mockResolvedValue({ total: 5 })
    countClubsWithoutCountry.mockResolvedValue({ europe: 1, total: 1 })

    expect(lines(renderToStaticMarkup(await AdminPage()))).toEqual(
      expect.arrayContaining([
        'Kwaliteit van wedstrijden: 4 ontbrekende gegevens',
        'Kwaliteit van personen: 1 ontbrekend gegeven',
        'Stadions en clubs: 5 ontbrekende gegevens',
        'Clubs zonder land: 1 club',
      ]),
    )

    countClubsWithoutCountry.mockResolvedValue({ europe: 1, total: 3 })
    expect(lines(renderToStaticMarkup(await AdminPage()))).toContain('Clubs zonder land: 3 clubs')
  })

  it('names each list of Te doen after the heading of its part, and leaves an empty part out', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    countFanStories.mockResolvedValue({ wachtend: 1 })

    const html = todo(renderToStaticMarkup(await AdminPage()))

    expect(headings(html)).toEqual(['h2 Te doen', 'h3 Wacht op jouw besluit'])
    expect(html).toMatch(/<h3[^>]*id="te-doen-besluit"/)
    expect(html).toMatch(/<ul[^>]*aria-labelledby="te-doen-besluit"/)
  })

  it('tells an editor how many messages of visitors are open, and nobody else (issue 2579)', async () => {
    countOpenReaderMessages.mockResolvedValue(2)
    requireRole.mockResolvedValue({ email: '', firstName: 'Ruben', role: 'editor', userId: 1 })

    const html = renderToStaticMarkup(await AdminPage())

    expect(todo(html)).toContain('href="/beheer/lezerspost"')
    expect(todo(html)).toContain('2 berichten van bezoekers')

    countOpenReaderMessages.mockClear()
    requireRole.mockResolvedValue({ email: '', firstName: 'Anna', role: 'author', userId: 2 })

    expect(renderToStaticMarkup(await AdminPage())).not.toContain('lezerspost')
    expect(countOpenReaderMessages).not.toHaveBeenCalled()
  })

  it('tells an editor how many stories of fans wait, and nobody else', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    countFanStories.mockResolvedValue({ wachtend: 1 })
    expect(renderToStaticMarkup(await AdminPage())).toContain('>1 stukje van Fan ’e tribune</a>')

    countFanStories.mockResolvedValue({ wachtend: 3 })
    expect(renderToStaticMarkup(await AdminPage())).toContain('>3 stukjes van Fan ’e tribune</a>')

    requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'author', userId: 2 })
    expect(renderToStaticMarkup(await AdminPage())).not.toContain('stukjes van')
  })

  it('tells an editor how many differences with Wikipedia wait for a decision, and nobody else', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: [currentSeason], total: 1 }))
    expect(renderToStaticMarkup(await AdminPage())).toContain('>1 afwijking van Wikipedia</a>')

    countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: [currentSeason], total: 3 }))
    expect(renderToStaticMarkup(await AdminPage())).toContain('>3 afwijkingen van Wikipedia</a>')

    countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: [], total: 0 }))
    expect(renderToStaticMarkup(await AdminPage())).not.toContain('afwijking')

    countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: [currentSeason], total: 3 }))
    requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'author', userId: 2 })
    const html = renderToStaticMarkup(await AdminPage())

    expect(html).not.toContain('afwijking')
    expect(html).not.toContain('Te doen')
    expect(countWaitingDifferences).toHaveBeenCalledTimes(3)
  })

  it('tells an editor how many changes of Wikipedia are held back, and nobody else', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    countHeldChanges.mockResolvedValue({ seasons: ['2013/14'], total: 1 })
    expect(renderToStaticMarkup(await AdminPage())).toContain('>1 wijziging van Wikipedia</a>')

    countHeldChanges.mockResolvedValue({ seasons: ['2013/14'], total: 3 })
    expect(renderToStaticMarkup(await AdminPage())).toContain('>3 wijzigingen van Wikipedia</a>')

    // Each line counts its own kind: held changes do not make a line about differences.
    expect(renderToStaticMarkup(await AdminPage())).not.toContain('afwijking')

    countHeldChanges.mockResolvedValue({ seasons: [], total: 0 })
    expect(renderToStaticMarkup(await AdminPage())).not.toContain('wijziging')

    countHeldChanges.mockResolvedValue({ seasons: ['2013/14'], total: 3 })
    requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'author', userId: 2 })
    countHeldChanges.mockClear()
    const html = renderToStaticMarkup(await AdminPage())

    expect(html).not.toContain('wijziging')
    expect(html).not.toContain('Te doen')
    expect(countHeldChanges).not.toHaveBeenCalled()
  })

  it('links the line about held changes to the group Te doen of the season that holds them', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    const link = async () =>
      (renderToStaticMarkup(await AdminPage()).match(
        /<a [^>]*href="([^"]*)"[^>]*>\d+ wijzigingen? van Wikipedia<\/a>/,
      ) ?? [])[1]
    const slug = currentSeason.replace('/', '-')

    countHeldChanges.mockResolvedValue({ seasons: [currentSeason, '2013/14'], total: 2 })
    expect(await link()).toBe(`/beheer/wedstrijden?seizoen=${slug}#te-doen`)

    // A season that is over: the newest one that holds a change.
    countHeldChanges.mockResolvedValue({ seasons: ['2024/25', '2013/14'], total: 2 })
    expect(await link()).toBe('/beheer/wedstrijden?seizoen=2024-25#te-doen')
  })

  it('tells an editor how many matches of the season still lack something, and nobody else', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    readStartWork.mockResolvedValue({ others: 1 })
    expect(renderToStaticMarkup(await AdminPage())).toContain('>1 wedstrijd waar nog iets ontbreekt</a>')

    readStartWork.mockResolvedValue({ others: 4 })
    const html = renderToStaticMarkup(await AdminPage())
    const slug = currentSeason.replace('/', '-')

    expect(readStartWork).toHaveBeenLastCalledWith({}, expect.any(Date))
    expect(html).toContain('>4 wedstrijden waar nog iets ontbreekt</a>')
    expect(hrefs(todo(html))).toContain(`/beheer/wedstrijden?seizoen=${slug}#te-doen`)
    expect(html).not.toContain('zonder uitslag')

    requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'author', userId: 2 })
    readStartWork.mockClear()
    expect(renderToStaticMarkup(await AdminPage())).not.toContain('ontbreekt')
    expect(readStartWork).not.toHaveBeenCalled()
  })

  it('puts the step of the card Aan de beurt under Nu, in bold, and counts the other matches apart', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: [currentSeason], total: 1 }))
    readStartWork.mockResolvedValue({
      others: 3,
      step: { href: '/beheer/wedstrijden/412/gegevens', label: 'Gegevens invullen: sc Heerenveen - SC Cambuur' },
    })

    const html = todo(renderToStaticMarkup(await AdminPage()))

    expect(headings(html)).toEqual(['h2 Te doen', 'h3 Nu', 'h3 Wacht op jouw besluit', 'h3 Aanvullen en verbeteren'])
    expect(html).toMatch(/<strong><a [^>]*href="\/beheer\/wedstrijden\/412\/gegevens"/)
    expect(html.match(/<strong>/g)).toHaveLength(1)
    expect(lines(html).map((line) => line.replace(/: $/, ''))).toEqual([
      'Gegevens invullen: sc Heerenveen - SC Cambuur',
      '1 afwijking van Wikipedia',
      '3 andere wedstrijden waar nog iets ontbreekt',
    ])

    // Only the step, without other matches: no line about them.
    readStartWork.mockResolvedValue({
      others: 0,
      step: { href: '/beheer/wedstrijden/413/gegevens/live', label: 'Bijhouden: SC Cambuur - sc Heerenveen' },
    })
    expect(todo(renderToStaticMarkup(await AdminPage()))).not.toContain('ontbreekt')

    // A calm card has no step: no part Nu, and the line keeps its own words.
    readStartWork.mockResolvedValue({ others: 1 })
    const calm = todo(renderToStaticMarkup(await AdminPage()))

    expect(headings(calm)).not.toContain('h3 Nu')
    expect(calm).toContain('>1 wedstrijd waar nog iets ontbreekt</a>')
  })

  it('tells an editor which player differences wait, and nobody else (#1305)', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    countWaitingStatDifferences.mockResolvedValue(new Map([['2024/25', 2]]))
    countWaitingFieldDifferences.mockResolvedValue(
      new Map([
        ['2023/24', 1],
        [currentSeason, 3],
      ]),
    )

    const html = todo(renderToStaticMarkup(await AdminPage()))

    expect(lines(html)).toEqual(['2 spelerscijfers verschillen', '4 spelersgegevens verschillen'])
    expect(hrefs(html)).toEqual([
      '/beheer/spelers/kwaliteit/spelerscijfers/2024-25',
      `/beheer/spelers/kwaliteit/spelersgegevens/${currentSeason.replace('/', '-')}`,
    ])
  })

  it('tells an editor how many records that were klaar are no longer right, with a link to the list (#1077)', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    expect(renderToStaticMarkup(await AdminPage())).not.toContain('klop')

    const slug = currentSeason.replace('/', '-')

    countRecordsToCheck.mockResolvedValue({ seasons: [currentSeason, '2024/25'], total: 1 })
    expect(renderToStaticMarkup(await AdminPage())).toContain('>1 wedstrijd met gegevens die niet kloppen</a>')

    expect(hrefs(todo(renderToStaticMarkup(await AdminPage())))).toEqual([
      `/beheer/wedstrijden?seizoen=${slug}#te-doen`,
    ])

    countRecordsToCheck.mockResolvedValue({ seasons: ['2024/25', '2023/24'], total: 2 })
    expect(renderToStaticMarkup(await AdminPage())).toContain('>2 wedstrijden met gegevens die niet kloppen</a>')

    requireRole.mockResolvedValue({ email: 'sanne@example.org', role: 'author', userId: 2 })
    countRecordsToCheck.mockClear()
    expect(renderToStaticMarkup(await AdminPage())).not.toContain('klop')
    expect(countRecordsToCheck).not.toHaveBeenCalled()
  })

  it('lists the lines of the card one under the other, the differences first', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: [currentSeason], total: 2 }))
    countHeldChanges.mockResolvedValue({ seasons: ['2013/14'], total: 1 })
    readStartWork.mockResolvedValue({ others: 3 })

    const html = renderToStaticMarkup(await AdminPage())
    expect(lines(todo(html))).toEqual([
      '2 afwijkingen van Wikipedia',
      '1 wijziging van Wikipedia',
      '3 wedstrijden waar nog iets ontbreekt',
    ])
  })

  it('counts the differences of the archive of the Fansite on a line of their own (#2868)', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    const none = { seasons: [], total: 0 }

    countWaitingDifferences.mockResolvedValue(waitingWith(none, { seasons: ['2001/02'], total: 1 }))
    const one = todo(renderToStaticMarkup(await AdminPage()))

    expect(lines(one)).toEqual(['1 verschil uit het archief van de Fansite'])
    expect(hrefs(one)).toEqual(['/beheer/wedstrijden?seizoen=2001-02#te-doen'])

    countWaitingDifferences.mockResolvedValue(
      waitingWith({ seasons: ['2024/25'], total: 1 }, { seasons: ['2001/02', '1999/00'], total: 2 }),
    )
    const both = todo(renderToStaticMarkup(await AdminPage()))

    expect(lines(both)).toEqual(['1 afwijking van Wikipedia', '2 verschillen uit het archief van de Fansite'])
    expect(hrefs(both)).toEqual([
      '/beheer/wedstrijden?seizoen=2024-25#te-doen',
      '/beheer/wedstrijden?seizoen=2001-02#te-doen',
    ])
  })

  it('links the line about differences to the group Te doen of the season that holds them', async () => {
    requireRole.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })
    const link = async () =>
      (renderToStaticMarkup(await AdminPage()).match(
        /<a [^>]*href="([^"]*)"[^>]*>\d+ afwijkingen? van Wikipedia<\/a>/,
      ) ?? [])[1]
    const slug = currentSeason.replace('/', '-')

    // The current season wins when it has some, whatever other seasons hold.
    countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: [currentSeason, '2024/25'], total: 2 }))
    expect(await link()).toBe(`/beheer/wedstrijden?seizoen=${slug}#te-doen`)

    // Otherwise the newest season that has some, which is the first the count gives.
    countWaitingDifferences.mockResolvedValue(waitingWith({ seasons: ['2024/25', '2023/24'], total: 2 }))
    expect(await link()).toBe('/beheer/wedstrijden?seizoen=2024-25#te-doen')
  })

  it('shows nothing to somebody without a session', async () => {
    requireRole.mockRejectedValue(new Error('redirect to /beheer/inloggen'))

    await expect(AdminPage()).rejects.toThrow('redirect to /beheer/inloggen')
  })
})

describe('the login page', () => {
  const render = async (fout?: string) =>
    renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve(fout === undefined ? {} : { fout }) }))

  it('asks for an email address and nothing else: no password, no puzzle', async () => {
    const html = await render()

    expect(headings(html)).toEqual(['h1 Inloggen voor beheer'])
    expect(html.match(/<input[^>]*>/g)).toHaveLength(1)
    expect(html).toMatch(/<label[^>]*for="e-mail"[^>]*>E-mailadres<\/label>/)
    expect(html).toMatch(
      /<input[^>]*autoComplete="email"[^>]*type="email"|<input[^>]*type="email"[^>]*autoComplete="email"/i,
    )
    expect(html).toMatch(/<input[^>]*name="email"/)
    expect(html).toContain('Je hebt geen wachtwoord nodig.')
    expect(html.match(/<button[^>]*>(.*?)<\/button>/g)).toEqual(['<button type="submit">Stuur me een link</button>'])
    expect(html).not.toMatch(/captcha|password/i)
  })

  it('shows no error at first', async () => {
    expect(await render()).not.toContain('Er is iets mis')
  })

  it('shows a wrong address in the summary and at the field', async () => {
    const message = 'Vul een e-mailadres in, zoals naam@voorbeeld.nl.'
    const html = await render('ongeldig')

    expect(html).toContain('Er is iets mis')
    expect(html).toContain(`<a href="#e-mail">${message}</a>`)
    expect(html).toContain('aria-invalid="true"')
    expect(html.split(message)).toHaveLength(3)
  })

  it.each([
    ['te-veel', 'Er zijn te veel links gevraagd. Probeer het over een kwartier opnieuw.'],
    ['link', 'Die link werkt niet meer. Vraag hieronder een nieuwe aan.'],
  ])('says %s in a message above the form, and does not mark the field as wrong', async (fout, message) => {
    const html = await render(fout)

    expect(html).toContain(`<p>${message}</p>`)
    expect(html).not.toContain('Er is iets mis')
    expect(html).not.toContain('aria-invalid')
    expect(html.split(message)).toHaveLength(2)
  })

  it('shows no message for an error it does not know, and does not repeat what the address says', async () => {
    const html = await render('<script>alert(1)</script>')

    expect(html).not.toContain('Er is iets mis')
    expect(html).not.toContain('alert(1)')
  })

  it('goes on to the admin for somebody who is logged in already', async () => {
    sessionToken.mockResolvedValue('token')
    findSession.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })

    await expect(render()).rejects.toThrow('redirect to /beheer')
  })

  it('shows the form to somebody with a cookie whose session has ended', async () => {
    sessionToken.mockResolvedValue('token')
    findSession.mockResolvedValue(undefined)

    expect(await render()).toContain('Stuur me een link')
  })
})

describe('the page after the request', () => {
  const render = async (query: Record<string, string> = {}) =>
    renderToStaticMarkup(await SentPage({ searchParams: Promise.resolve(query) }))

  it('says the same to everybody: if the address has an account, a link and a code were mailed', async () => {
    const html = await render({ ref: 'abc' })

    expect(headings(html)).toEqual(['h1 Kijk in je mail'])
    expect(html).toContain('Als dit adres een account heeft, hebben we een link en een code gemaild.')
    expect(html).toContain('De link en de code werken 15 minuten en één keer.')
    expect(html).toContain('<a href="/beheer/inloggen">Een ander adres proberen</a>')
  })

  it('has a field for the code that iOS can fill in from the mail, with a label and no error at first', async () => {
    const html = await render({ ref: 'abc' })
    const input = html.match(/<input[^>]*name="code"[^>]*>/)?.[0] ?? ''

    expect(html).toMatch(/<label[^>]*for="code"[^>]*>Code uit de mail/)
    expect(input).toContain('autoComplete="one-time-code"')
    expect(input).toContain('inputMode="numeric"')
    expect(html).toContain('Inloggen met code')
    expect(html).not.toContain('Die code werkt niet')
    expect(html).not.toContain('abc')
  })

  it('shows one error for a code that did not work, on the field and in the summary', async () => {
    const html = await render({ fout: 'code', ref: 'abc' })

    expect(html.match(/Die code werkt niet\./g)).toHaveLength(2)
    expect(html).toContain('aria-invalid="true"')
  })

  it('has no field without a reference of a request', async () => {
    expect(await render()).not.toContain('name="code"')
  })
})

describe('the page of the link', () => {
  const render = async (token?: string) =>
    renderToStaticMarkup(await ConfirmPage({ searchParams: Promise.resolve(token === undefined ? {} : { token }) }))

  it('logs in only with a button, so opening the link does not use it up', async () => {
    loginLinkWorks.mockResolvedValue(true)

    const html = await render('abc')

    expect(headings(html)).toEqual(['h1 Inloggen'])
    // The page says that the link is right and what to do now, above the button, so the extra
    // click is no surprise.
    expect(html).toContain('Deze link klopt. Kies hieronder Inloggen om binnen te komen.')
    expect(html.indexOf('Deze link klopt.')).toBeLessThan(html.indexOf('<button'))
    expect(html).not.toContain('Deze link werkt niet')
    expect(html.match(/<button[^>]*>(.*?)<\/button>/g)).toEqual(['<button type="submit">Inloggen</button>'])
    expect(html).not.toContain('abc')
    expect(loginLinkWorks).toHaveBeenCalledExactlyOnceWith({}, 'abc')
  })

  it.each([undefined, 'abc'])(
    'says the link does not work for token %j that does not work, and links to a new one',
    async (token) => {
      loginLinkWorks.mockResolvedValue(false)

      const html = await render(token)

      expect(headings(html)).toEqual(['h1 Deze link werkt niet'])
      expect(html).toContain('De link is verlopen of al gebruikt.')
      expect(html).not.toContain('Deze link klopt')
      expect(html).toContain('<a href="/beheer/inloggen">Vraag een nieuwe link aan</a>')
      expect(html).not.toContain('<button')
    },
  )

  it('does not ask the database about an address without a token', async () => {
    await render()

    expect(loginLinkWorks).not.toHaveBeenCalled()
  })
})

describe('the bar "Op deze pagina:" of the start of the admin', () => {
  // The slot has the bar of the screens first, and under it the bar of the cards.
  const bar = async () => {
    const [, cards] = (await Shortcuts()).props.children as [unknown, Promise<null | ReactElement>]

    return cards
  }
  const account = (role: string) => ({ email: 'ferdi@example.org', firstName: 'Ferdi', role, userId: 1 })
  const page = async () => renderToStaticMarkup(await AdminPage())

  it('links to each of the five cards of an editor', async () => {
    requireRole.mockResolvedValue(account('editor'))

    expect(expectShortcuts(await bar(), await page())).toBe(5)
  })

  it('is not there for an author, who has one card, nor without a login', async () => {
    requireRole.mockResolvedValue(account('author'))

    expect(await bar()).toBeNull()

    requireRole.mockRejectedValue(new Error('redirect to /beheer/inloggen'))

    expect(await bar()).toBeNull()
  })
})

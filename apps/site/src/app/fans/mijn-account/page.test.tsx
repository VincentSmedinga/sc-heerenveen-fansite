import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { OwnStory } from '#src/fans/stories'

import DataShortcuts from '#src/app/@shortcuts/fans/mijn-account/gegevens/page'
import AccountShortcuts from '#src/app/@shortcuts/fans/mijn-account/page'
import { expectShortcuts } from '#src/expect-shortcuts'

import ChangeEmailPage from './e-mailadres/page'
import MyDataPage from './gegevens/page'
import ClosedPage from './opgeheven/page'
import CloseAccountPage from './opheffen/page'
import ConfirmCloseAccountPage from './opheffen/zeker/page'
import MyAccountPage from './page'
import ChangeNamePage from './schermnaam/page'

/** The words of the link to `href`, without the tags around its last word and its arrow. */
const linkText = (html: string, href: string) =>
  new RegExp(`<a[^>]*href="${href}"[^>]*>(.*?)</a>`, 's').exec(html)?.[1]?.replaceAll(/<[^>]*>/g, '')

const { changedAt, requireSupporter } = vi.hoisted(() => ({
  changedAt: { value: null as Date | null },
  requireSupporter: vi.fn(() =>
    Promise.resolve({ blocked: false, email: 'tjalle@example.org', screenName: 'Tjalle99', supporterId: 1 }),
  ),
}))

// One row of the account, whatever is asked: the choice for the rankings and the last change of
// the name.
const blocked = { value: false }
const edited = { value: false }
const sent = { value: 0 }
const stories: { value: OwnStory[] } = { value: [] }
const updates: unknown[] = []
// What the game of the ratings keeps of this supporter, for the pages that show it.
const rated: {
  value: undefined | { columns: string[]; rows: { cells: string[]; header: string }[]; summary: string }
} = { value: undefined }
const query = {
  from: () => query,
  innerJoin: () => query,
  // The list of predictions goes on with `orderBy`: this supporter predicted nothing.
  where: () =>
    Object.assign(
      Promise.resolve([
        {
          blockedAt: blocked.value ? new Date('2026-12-10T10:00:00Z') : null,
          blockedReason: blocked.value ? 'ongepaste schermnaam' : null,
          changedAt: changedAt.value,
          count: sent.value,
          createdAt: new Date('2026-12-03T10:00:00Z'),
          editedByEditors: edited.value,
          email: 'tjalle@example.org',
          inRankings: false,
          lastVisitOn: '2026-12-19',
          remindByEmail: false,
          screenName: 'Tjalle99',
          screenNameChangedAt: null,
          storySends: stories.value.length,
          storySendsOn: stories.value.length === 0 ? null : '2026-12-20',
        },
      ]),
      { orderBy: () => Promise.resolve([]) },
    ),
}

vi.mock('#src/fans/require-supporter', () => ({ requireSupporter, supporterToken: () => Promise.resolve('sessie') }))
// What the games keep is tested with their readers; here nothing was played, but for `rated`.
vi.mock('#src/fans/rating-data', () => ({ ratingData: () => Promise.resolve(rated.value) }))
vi.mock('#src/fans/fjouwer', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fjouwerData: () => Promise.resolve(undefined),
}))
vi.mock('#src/app/fans/mijn-account/actions', () => ({ closeMyAccount: vi.fn() }))
vi.mock('#src/fans/stories', () => ({ listStories: () => Promise.resolve(stories.value) }))
vi.mock('#src/database', () => ({
  getDatabase: () => ({
    db: {
      select: () => query,
      update: () => ({
        set: (values: unknown) => ({
          where: () => {
            updates.push(values)

            return Promise.resolve()
          },
        }),
      }),
    },
  }),
}))
vi.mock('./actions', () => ({
  changeName: vi.fn(),
  closeMyAccount: vi.fn(),
  logOut: vi.fn(),
  logOutEverywhere: vi.fn(),
  requestEmailChange: vi.fn(),
  saveRankings: vi.fn(),
  saveReminder: vi.fn(),
}))

beforeEach(() => {
  changedAt.value = null
  blocked.value = false
  edited.value = false
  updates.length = 0
  stories.value = []
  rated.value = undefined
  vi.useFakeTimers({ now: new Date('2026-12-20T12:00:00Z'), toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

const render = async (melding?: string) =>
  renderToStaticMarkup(await MyAccountPage({ searchParams: Promise.resolve(melding === undefined ? {} : { melding }) }))

describe('Mijn account', () => {
  it('has the card with the data, each with a link to change it, the switch and the card to log out', async () => {
    const html = await render()

    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h2[^>]*>Jouw gegevens<\/h2>/)
    expect(html).toContain('Tjalle99')
    expect(html).toContain('Je kunt hem één keer per 30 dagen wijzigen.')
    expect(html).toContain('Alleen om in te loggen. Niemand anders ziet het.')
    expect(html).toMatch(/href="\/fans\/mijn-account\/schermnaam">Wijzigen<span[^>]*> schermnaam<\/span>/)
    expect(html).toMatch(/href="\/fans\/mijn-account\/e-mailadres">Wijzigen<span[^>]*> e-mailadres<\/span>/)
    // The choice of the account, off here, and a button to save without JavaScript.
    expect(html).toMatch(/<input[^>]*role="switch"/)
    expect(html).not.toMatch(/<input[^>]*role="switch"[^>]*checked/)
    expect(html).toContain('Andere fans zien dan je schermnaam en je punten.')
    expect(html).toMatch(/<h2[^>]*>Instellingen<\/h2>/)
    expect(html).toContain('>Opslaan<span class="hf-visually-hidden"> naam in de standen</span></button>')
    expect(html).toMatch(/<section[^>]*aria-label="Uitloggen en je account"[\s\S]*hf-card-soft/)
  })

  it('says that a change was made, and only for the words it knows', async () => {
    expect(await render('schermnaam')).toContain('Je schermnaam is gewijzigd.')
    expect(await render('e-mailadres')).toContain('Je e-mailadres is gewijzigd.')
    expect(await render('iets')).not.toContain('gewijzigd.')
  })

  it('shows a blocked supporter no way to change anything', async () => {
    requireSupporter.mockResolvedValueOnce({
      blocked: true,
      email: 'tjalle@example.org',
      screenName: 'Tjalle99',
      supporterId: 1,
    })

    const html = await render()

    expect(html).not.toContain('Wijzigen')
    expect(html).not.toContain('role="switch"')
    expect(html).toContain('Uitloggen')
  })
})

describe('the page to change the name', () => {
  it('has the link back, the intro, the field with its hint and the buttons', async () => {
    const html = renderToStaticMarkup(await ChangeNamePage())

    expect(html).toMatch(
      /^<main[^>]*><div[^>]*><p><a href="\/fans\/mijn-account">[\s\S]*?M<\/span>ijn<\/span> account<\/a>/,
    )
    expect(html).toMatch(/<h1[^>]*>Schermnaam wijzigen<\/h1>/)
    expect(html).toContain('Hij staat meteen in alle standen, ook bij wat je eerder speelde.')
    expect(html).toContain('Daarna kun je hem 30 dagen niet wijzigen.')
    expect(html).toContain('>Opslaan</button>')
    expect(html).toMatch(/<a[^>]*href="\/fans\/mijn-account"[^>]*>Annuleren<\/a>/)
  })

  it('has the field in a white card with the heading Nieuwe schermnaam, and the buttons in it', async () => {
    const html = renderToStaticMarkup(await ChangeNamePage())
    const card = html.split('<section').find((part) => part.includes('id="wijzigen-kop"')) ?? ''

    expect(card).toMatch(/<h2[^>]*>Nieuwe schermnaam<\/h2>/)
    expect(card).toContain('hf-form-narrow')
    expect(card).toMatch(/<label[^>]*>Schermnaam<\/label>/)
    expect(card).toContain('>Opslaan</button>')
    expect(card).toContain('>Annuleren</a>')
    expect(card).not.toContain('hf-card-soft')
    // The link back and the heading of the page are outside the card.
    expect(html.indexOf('<h1')).toBeLessThan(html.indexOf('<section'))
  })

  it('says from when the name can be changed again, without the form, within 30 days', async () => {
    changedAt.value = new Date('2026-12-04T10:00:00Z')

    const html = renderToStaticMarkup(await ChangeNamePage())

    expect(html).toContain('Je wijzigde je naam op 4 december. Vanaf 3 januari kun je hem weer wijzigen.')
    expect(html).not.toContain('Opslaan')
  })
})

describe('the page to change the address', () => {
  it('says what happens, and has the field for an address and the buttons', async () => {
    const html = renderToStaticMarkup(await ChangeEmailPage())

    expect(html).toMatch(/<h1[^>]*>E-mailadres wijzigen<\/h1>/)
    expect(html).toContain('Je oude adres krijgt daarna een bericht.')
    expect(html).toMatch(/<input[^>]*autoComplete="email"|<input[^>]*autocomplete="email"/)
    expect(html).toMatch(/<h2[^>]*>Nieuw e-mailadres<\/h2>/)
    expect(html).toContain('>Stuur de link</button>')
    expect(html).toContain('>Annuleren</a>')
  })
})

describe('Mijn account, with the cards of #1454', () => {
  it('has the card of what was played, with the link to all the data, and the card to close', async () => {
    const html = await render()

    expect(html).toMatch(/<h2[^>]*>Wat je speelde<\/h2>/)
    expect(html).toMatch(
      /href="\/fans\/mijn-account\/gegevens">Alles wat we van je <span class="hf-icon-word">beware<span class="hf-icon-tail">n</,
    )
    expect(html).toMatch(/<h2[^>]*>Account opheffen<\/h2>/)
    expect(html).toContain('hf-card-strip-red')
    expect(linkText(html, '/fans/mijn-account/opheffen')).toBe('Account opheffen')
    expect(html).toContain(
      'Je naam, je e-mailadres en je verhalen gaan weg. Wat je speelde, blijft zonder naam in de cijfers.',
    )
    expect(html).toMatch(
      /href="\/fans\/mijn-account\/opheffen">Account <span class="hf-icon-word">opheffe<span class="hf-icon-tail">n</,
    )
  })

  it('has a row for each game, which says when nothing was played', async () => {
    const html = await render()

    expect(html).toMatch(/<dt class="hf-meta">Foarsizzing<\/dt><dd><p>Nog niets\.<\/p><\/dd>/)
    expect(html).toMatch(/<dt class="hf-meta">Fankwis<\/dt><dd><p>Nog niets\.<\/p><\/dd>/)
  })

  it('lets a blocked supporter see the data and close the account', async () => {
    requireSupporter.mockResolvedValueOnce({
      blocked: true,
      email: 'tjalle@example.org',
      screenName: 'Tjalle99',
      supporterId: 1,
    })

    const html = await render()

    expect(html).toContain('href="/fans/mijn-account/gegevens"')
    expect(html).toContain('href="/fans/mijn-account/opheffen"')
  })

  it('says that a blocked account is blocked, and refers to Contact', async () => {
    requireSupporter.mockResolvedValueOnce({
      blocked: true,
      email: 'tjalle@example.org',
      screenName: 'Tjalle99',
      supporterId: 1,
    })

    const html = await render()

    expect(html).toContain('Je account is geblokkeerd.')
    expect(html).toContain('<a href="/contact">Contact</a>')
    // A blocked account can't change its name, and has no switch for the rankings.
    expect(html).not.toContain('href="/fans/mijn-account/schermnaam"')
    expect(await render()).not.toContain('Je account is geblokkeerd.')
  })

  it('tells once that the editors changed the screen name', async () => {
    edited.value = true

    const html = await render()

    expect(html).toContain('De redactie heeft je schermnaam aangepast.')
    expect(updates).toEqual([{ screenNameEditedByEditors: false }])

    edited.value = false
    updates.length = 0

    expect(await render()).not.toContain('De redactie heeft je schermnaam aangepast.')
    expect(updates).toEqual([])
  })
})

describe('the reminder by e-mail on Mijn account', () => {
  it('is a switch with its explanation, off, and the notice at the top says what was saved', async () => {
    const html = await render('herinnering-aan')

    expect(html).toMatch(/<input[^>]*id="herinnering"[^>]*role="switch"/)
    expect(html).not.toMatch(/<input[^>]*id="herinnering"[^>]*checked/)
    expect(html).toContain('Herinnering per e-mail')
    expect(html).toContain('De dag voor een wedstrijd, als je nog niet voorspelde.')
    expect(html).toContain('De herinnering staat aan.')
    expect(await render('herinnering-uit')).toContain('De herinnering staat uit.')
  })
})

describe('the page of all the data', () => {
  it('shows everything the account holds, what others see, and nothing played yet', async () => {
    const html = renderToStaticMarkup(await MyDataPage())

    expect(html).toMatch(/<h1[^>]*>Alles wat we van je bewaren<\/h1>/)
    expect(html).toContain('Andere fans zien alleen je schermnaam en je punten in de standen.')

    for (const [term, value] of [
      ['Schermnaam', 'Tjalle99'],
      ['E-mailadres', 'tjalle@example.org'],
      ['Gemaakt op', '3 december 2026'],
      ['Laatste bezoek', '19 december 2026'],
      ['In de standen', 'Nee'],
      ['Herinnering per e-mail', 'Nee'],
      ['Herinneringen verstuurd', 'Nog geen'],
      ['Naam gewijzigd', 'Nooit'],
    ]) {
      expect(html).toContain(`<dt class="hf-meta">${term}</dt><dd>${value}</dd>`)
    }

    expect(html).toMatch(/Nog niets\. <a href="\/fans\/foarsizzing">Doe mee aan de Foarsizzing<\/a>/)

    sent.value = 2
    expect(renderToStaticMarkup(await MyDataPage())).toContain(
      '<dt class="hf-meta">Herinneringen verstuurd</dt><dd>Voor 2 wedstrijden</dd>',
    )
    sent.value = 0
    expect(html).not.toContain('Geblokkeerd')
    expect(html).toContain('Geen IP-adres, geen browser, geen echte naam: die bewaren we niet.')
    expect(html).toContain('href="/privacy#account"')
  })
})

describe('the page of all the data of a blocked account', () => {
  it('has the row Geblokkeerd, with the date and the reason', async () => {
    blocked.value = true

    const html = renderToStaticMarkup(await MyDataPage())

    expect(html).toContain('<dt class="hf-meta">Geblokkeerd</dt><dd>Sinds 10 december 2026: ongepaste schermnaam</dd>')
  })
})

describe('closing the account', () => {
  it('says what goes and what stays, before a red strip that only goes on', async () => {
    const html = renderToStaticMarkup(await CloseAccountPage({ searchParams: Promise.resolve({}) }))

    expect(html).toMatch(/<h1[^>]*>Account opheffen<\/h1>/)
    expect(html).not.toContain('Dat duurde te lang')
    expect(html).toMatch(/<h3[^>]*>Dit gaat weg<\/h3>/)
    expect(html).toMatch(/<h3[^>]*>Dit blijft, zonder naam<\/h3>/)
    expect(html).toContain('Vraag het de redactie met <a href="/contact">het contactformulier</a> voordat je opheft.')
    // Both go in the red strip at the foot of the card, as links: nothing is removed here.
    expect(html).toContain('hf-card-strip-red')
    expect(linkText(html, '/fans/mijn-account/opheffen/zeker')).toBe('Account opheffen')
    // The page also has a link back to the account above the card, so look in the strip.
    expect(linkText(html.slice(html.indexOf('hf-card-strip-red')), '/fans/mijn-account')).toBe('Toch maar niet')
    expect(html).not.toContain('<button')
    expect(html).not.toContain('>Annuleren</a>')
    // The consequences stand before the strip.
    expect(html.indexOf('Dit gaat weg')).toBeLessThan(html.indexOf('hf-card-strip-red'))
  })

  it('says so when the confirmation took too long, with the focus on the notice', async () => {
    const html = renderToStaticMarkup(
      await CloseAccountPage({ searchParams: Promise.resolve({ melding: 'verlopen' }) }),
    )

    expect(html).toMatch(/id="melding"[^>]*tabindex="-1"/)
    expect(html).toContain('Dat duurde te lang. Je account bestaat nog. Probeer het opnieuw.')
    expect(html.indexOf('Dat duurde te lang')).toBeLessThan(html.indexOf('Dit gaat weg'))
  })

  it('asks for the confirmation with the name, a red button with a proof, and a way back', async () => {
    const html = renderToStaticMarkup(await ConfirmCloseAccountPage())

    expect(html).toMatch(/<h1[^>]*>Weet je het zeker\?<\/h1>/)
    expect(html).toContain('Je account <strong')
    expect(html).toContain('Dat kun je niet terugdraaien.')
    expect(html).toMatch(/name="gemaakt"[^>]*value="\d+"/)
    expect(html).toMatch(/name="bewijs"[^>]*value="[0-9a-f]{64}"/)
    expect(html).toContain('>Ja, hef mijn account op</button>')
    expect(html).toContain('hf-card-strip-blue')
    expect(linkText(html, '/fans/mijn-account')).toBe('Nee, terug')
    expect(html).toContain('<h1')
    expect(html.indexOf('<h1')).toBeGreaterThan(html.indexOf('hf-card'))
    expect(html).not.toMatch(/<button[^>]*>Nee, terug/)
    expect(html.match(/hf-button-danger/g)).toHaveLength(1)
  })

  it('ends on a page with the focus on its heading, a way home and a way to start again', () => {
    const html = renderToStaticMarkup(ClosedPage())

    expect(html).toMatch(
      /<h1[^>]*id="opgeheven"[^>]*tabindex="-1"[^>]*>Je account is opgeheven<\/h1>|<h1[^>]*tabindex="-1"[^>]*id="opgeheven"/i,
    )
    expect(html).toContain('href="/">Naar de voorpagina')
    expect(html).toContain('href="/fans/aanmelden">Opnieuw een account maken')
  })
})

describe('the stories with the data, and no longer on Mijn account (issues 2230 and 2275)', () => {
  const path = '/fans/fan-e-tribune/wedstrijden/2026-27/2026-12-19-testclub'
  const story: OwnStory = {
    path,
    status: 'waiting',
    subject: {
      formPath: path,
      kind: 'match',
      match: {
        competition: 'Eredivisie',
        goalsAgainst: 1,
        goalsFor: 2,
        home: true,
        matchDate: '2026-12-19',
        opponent: 'Testclub',
        status: 'played',
      } as Extract<OwnStory['subject'], { kind: 'match' }>['match'],
      publicPath: '/wedstrijden/2026-27/2026-12-19-testclub',
    },
    submittedAt: new Date('2026-12-20T10:00:00Z'),
    text: 'Een verzonnen verhaal.',
  }

  it('names a story at a player with "(speler)" behind his name (#2233)', async () => {
    const formPath = '/fans/fan-e-tribune/spelers/jan-de-vries'

    stories.value = [
      {
        ...story,
        path: formPath,
        subject: {
          formPath,
          kind: 'player',
          name: 'Jan de Vries',
          personId: 7,
          publicPath: '/spelers/jan-de-vries',
        },
      },
    ]

    expect(renderToStaticMarkup(await MyDataPage())).toContain(`href="${formPath}">Jan de Vries (speler)</a>`)
  })

  it('shows each story with the data, with its state, the way to its form and the day', async () => {
    stories.value = [story]

    const html = renderToStaticMarkup(await MyDataPage())

    expect(html).toMatch(/<h2[^>]*>Je verhalen<\/h2>/)
    expect(html).toContain('Wacht op de redactie')
    expect(html).toContain(`href="${story.path}">sc Heerenveen – Testclub<span`)
    expect(html).toContain(', 19 december 2026 · Eredivisie</span>')
    expect(html).toMatch(/<blockquote[^>]*>[\s\S]*Een verzonnen verhaal\.[\s\S]*20 december 2026[\s\S]*<\/blockquote>/)
  })

  it('has no card "Je verhalen" on Mijn account any more: the stories are on the page Fan ’e tribune', async () => {
    stories.value = [story]

    const html = await render()

    expect(html).not.toContain('Je verhalen</h2>')
    expect(html).not.toContain('Een verzonnen verhaal.')
  })

  it('leaves the card off the page with the data when there is no story', async () => {
    expect(renderToStaticMarkup(await MyDataPage())).not.toContain('Je verhalen</h2>')
  })

  it('links in the bar to the stories and to each game of all the data, once something was played', async () => {
    stories.value = [story]
    rated.value = {
      columns: ['Wedstrijd', 'Cijfer'],
      rows: [{ cells: ['8'], header: 'Testclub' }],
      summary: '1 cijfer',
    }

    // The account, the stories and the four games.
    expect(expectShortcuts(await DataShortcuts(), renderToStaticMarkup(await MyDataPage()))).toBe(6)
  })

  it('shows with the data how often a story was sent on the last day', async () => {
    stories.value = [story]

    expect(renderToStaticMarkup(await MyDataPage())).toContain(
      '<dt class="hf-meta">Verhalen ingestuurd of gewijzigd</dt><dd>1 keer op 20 december 2026</dd>',
    )
  })
})

describe('Mijn account, with cards and short texts (#2276)', () => {
  const section = (html: string, id: string) => html.split('<section').find((part) => part.includes(`id="${id}"`)) ?? ''

  it('has "Jouw gegevens" with the way to all the data in it, and no link in "Wat je speelde"', async () => {
    const html = await render()

    expect(section(html, 'gegevens-kop')).toContain('href="/fans/mijn-account/gegevens"')
    expect(section(html, 'gespeeld-kop')).not.toContain('<a ')
  })

  it('has the settings in a card of their own, each with what ticking does under its label', async () => {
    const html = await render()
    const card = section(html, 'instellingen-kop')

    expect(card).toContain('Mijn naam in de standen')
    expect(card).toContain('Herinnering per e-mail')
    expect(card.match(/role="switch"/g)).toHaveLength(2)
    expect(card).toContain('Andere fans zien dan je schermnaam en je punten.')
    expect(card).toContain('De dag voor een wedstrijd, als je nog niet voorspelde.')
    expect(card).not.toContain('<a ')
  })

  it('has the cards in the order of the design: data, settings, played, then log out and close', async () => {
    const html = await render()
    const places = ['gegevens-kop', 'instellingen-kop', 'gespeeld-kop', 'uitloggen-kop', 'opheffen-kop'].map((id) =>
      html.indexOf(`id="${id}"`),
    )

    expect(places).toEqual([...places].sort((a, b) => a - b))
    expect(places.every((place) => place > 0)).toBe(true)
  })

  it('says in the card to log out how long you stay logged in', async () => {
    expect(section(await render(), 'uitloggen-kop')).toContain(
      'Je blijft 90 dagen ingelogd. Uitloggen gaat met één klik.',
    )
  })

  it('leaves the card with the settings out for a blocked supporter', async () => {
    requireSupporter.mockResolvedValueOnce({
      blocked: true,
      email: 'tjalle@example.org',
      screenName: 'Tjalle99',
      supporterId: 1,
    })

    expect(await render()).not.toContain('id="instellingen-kop"')
  })
})

describe('the bar "Op deze pagina:" of Mijn account', () => {
  const bar = () => AccountShortcuts({ searchParams: Promise.resolve({}) })

  it('links to each of the five cards, and is gone for a blocked account with four', async () => {
    expect(expectShortcuts(await bar(), await render())).toBe(5)

    blocked.value = true
    requireSupporter.mockResolvedValue({
      blocked: true,
      email: 'tjalle@example.org',
      screenName: 'Tjalle99',
      supporterId: 1,
    })

    expect(expectShortcuts(await bar(), await render())).toBe(4)
  })

  it('follows the cards of all the data', async () => {
    stories.value = []

    expect(expectShortcuts(await DataShortcuts(), renderToStaticMarkup(await MyDataPage()))).toBeLessThan(5)
  })

  it('is not there when the visitor is not logged in', async () => {
    requireSupporter.mockRejectedValue(new Error('NEXT_REDIRECT'))

    expect(await bar()).toBeNull()
    expect(await DataShortcuts()).toBeNull()
  })
})

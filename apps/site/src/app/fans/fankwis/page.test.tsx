import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import FantestPage, { generateMetadata } from './page'

const { closedFigures, currentSupporter, findEntry, loadArchive, loadMonthQuiz } = vi.hoisted(() => ({
  closedFigures: vi.fn(),
  currentSupporter: vi.fn(),
  findEntry: vi.fn(),
  loadArchive: vi.fn(),
  loadMonthQuiz: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/fantest-months', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  closedFigures,
  loadArchive,
}))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter }))
vi.mock('#src/fans/game-figures', () => ({ quizFigures: () => Promise.resolve({ played: 2052, quizzes: 42 }) }))
vi.mock('#src/fans/fantest-entry', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findEntry,
  loadMonthQuiz,
}))
vi.mock('./actions', () => ({ submitQuizAction: () => undefined }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

const quiz = {
  id: 4,
  intro: 'Een verzonnen inleiding.\nEn nog een regel.',
  month: 11,
  questions: Array.from({ length: 10 }, (_, index) => ({
    answers: ['a', 'b', 'c', 'd'],
    position: index + 1,
    text: `Redactievraag ${index + 1}?`,
  })),
  version: 'abc',
  year: 2026,
}
const supporter = { disabledAt: null, id: 7 }

const render = async (parameters: Record<string, string> = {}) =>
  renderToStaticMarkup(await FantestPage({ searchParams: Promise.resolve(parameters) }))

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-11-25T12:00:00Z') })
  currentSupporter.mockResolvedValue(undefined)
  loadMonthQuiz.mockResolvedValue(quiz)
  findEntry.mockResolvedValue(undefined)
  vi.stubEnv('SITE_ENV', 'local')
  closedFigures.mockResolvedValue(new Map())
  loadArchive.mockResolvedValue(
    [
      { averageTenths: 43, month: 1, questions: 10, year: 2003 },
      { averageTenths: undefined, month: 12, questions: 10, year: 2002 },
      { averageTenths: 38, month: 12, questions: 9, year: 2003 },
      { averageTenths: 41, month: 5, questions: 10, year: 2003 },
    ].map((month, id) => ({ ...month, id, source: 'oude-fansite' })),
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('the quiz of the month', () => {
  it('shows a visitor the introduction and the way in, and no question', async () => {
    const html = await render()

    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h2[^>]*>November 2026<\/h2>/)
    expect(html).toContain('Een verzonnen inleiding.')
    expect(html).toMatch(/<h3[^>]*>Inloggen<\/h3>/)
    expect(html).toContain('Log in om mee te doen.')
    expect(html).toMatch(/name="terug"[^>]*value="\/fans\/fankwis"/)
    expect(html).toContain('href="/fans/aanmelden"')
    expect(html.indexOf('Een verzonnen inleiding.')).toBeLessThan(html.indexOf('Log in om mee te doen.'))
    expect(html).not.toContain('Doe mee')
    expect(html).not.toContain('Redactievraag')
    expect(html).not.toContain('type="radio"')
  })

  it('stands above the archive', async () => {
    const html = await render()

    expect(html.indexOf('November 2026')).toBeLessThan(html.indexOf('Fankwis van toen'))
  })

  it('says that there is no quiz this month', async () => {
    loadMonthQuiz.mockResolvedValue(undefined)

    expect(await render()).toContain('Voor november 2026 staat er geen Fankwis klaar.')
  })

  it('gives a supporter ten groups of four radio buttons, and no timer', async () => {
    currentSupporter.mockResolvedValue(supporter)
    const html = await render()

    expect(html.match(/<fieldset/g)).toHaveLength(10)
    expect(html.match(/type="radio"/g)).toHaveLength(40)
    expect(html).toContain('Verstuur mijn antwoorden')
    expect(html).toContain('wat je verstuurt, kun je niet meer wijzigen')
    expect(html).toContain('name="versie"')
    expect(html).not.toMatch(/snel|seconden|minuten/i)
  })

  it('gives a supporter who took part the score and no question', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findEntry.mockResolvedValue({ score: 6 })
    const html = await render({ verstuurd: '1' })

    expect(findEntry).toHaveBeenCalledWith({}, 7, 4)
    expect(html).toContain('6 van 10')
    expect(html).toContain('Je antwoorden zijn verstuurd.')
    expect(html).not.toContain('Redactievraag')
    expect(html).not.toContain('type="radio"')
    expect(html).not.toMatch(/Goed\.|Fout\./)
  })

  it('says nothing about stored answers to a supporter without any', async () => {
    currentSupporter.mockResolvedValue(supporter)

    const html = await render({ al: '1', verstuurd: '1' })

    expect(html).not.toContain('Je antwoorden zijn verstuurd.')
    expect(html).not.toContain('Je hebt al meegedaan')
  })

  it.each([
    ['al', 'Je hebt al meegedaan aan deze Fankwis.'],
    ['gesloten', 'De Fankwis van je formulier is gesloten.'],
    ['gewijzigd', 'De redactie heeft de vragen net gewijzigd.'],
  ])('says what happened after "%s", only to a supporter', async (name, words) => {
    expect(await render({ [name]: '1' })).not.toContain(words)

    currentSupporter.mockResolvedValue(supporter)
    findEntry.mockResolvedValue({ score: 6 })
    expect(await render({ [name]: '1' })).toContain(words)
  })

  it('gives a blocked account no question, and the way to Contact', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: new Date(), id: 7 })
    const html = await render()

    expect(html).toContain('De redactie heeft je account geblokkeerd.')
    expect(html).toContain('href="/contact"')
    expect(html).not.toContain('Redactievraag')
    expect(html).not.toContain('type="radio"')
  })

  it('may be indexed for a visitor and not for a supporter', async () => {
    expect((await generateMetadata()).robots).toBeUndefined()

    currentSupporter.mockResolvedValue(supporter)
    expect((await generateMetadata()).robots).toEqual({ follow: false, index: false })
  })
})

describe('the archive of the Fankwis', () => {
  it('has the heading "Fankwis van toen" and one sentence that says what the icon means', async () => {
    const html = await render()

    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/<h2[^>]*>Fankwis van toen<\/h2>/)
    expect(html).toContain(
      'De vragen van 2001 tot en met 2005 komen uit het archief van de Fansite, gemaakt door de toenmalige redactie.',
    )
    expect(html).toMatch(/Het teken <svg[^>]*aria-hidden="true"[\s\S]*?<\/svg> is de gemiddelde score\./)
  })

  it('no longer repeats the credit and the explanation of every month above the cards', async () => {
    const html = await render()

    expect(html).not.toContain('Vragen uit het archief')
    expect(html).not.toContain('Je score van deze oude quizzen bewaren we niet.')
    expect(html).not.toContain('Eerdere maanden')
  })

  it('has a card for each year, the newest first, and the months of a year the newest first too', async () => {
    const html = await render()

    expect(html.indexOf('>2003<')).toBeLessThan(html.indexOf('>2002<'))
    expect(html.indexOf('>december<')).toBeLessThan(html.indexOf('>mei<'))
    expect(html.indexOf('>mei<')).toBeLessThan(html.indexOf('>januari<'))
    expect(html).toContain('href="/fans/fankwis/2003-05"')
    // A link names its year too for a screen reader, though a card heading holds the year.
    expect(html).toMatch(
      /<a [^>]*href="\/fans\/fankwis\/2003-05"[^>]*>mei<span class="[^"]*hf-visually-hidden[^"]*"> 2003<\/span><\/a>/,
    )
    expect(html).toContain('href="/fans/fankwis/2002-12"')
  })

  it('puts the cards side by side, with a table for each year and the icon in its head', async () => {
    const html = await render()

    expect(html).toContain('hf-card-columns-three')
    expect(html).toMatch(/<caption[^>]*>Fankwis 2003<\/caption>/)
    expect(html).toMatch(/<th[^>]*scope="col"[^>]*>Maand<\/th>/)
    expect(html).toContain('gemiddelde score')
  })

  it('gives each month the average as a number only, without "van 10" or "gemiddeld"', async () => {
    const html = await render()

    expect(html).toMatch(/>4,1<\/td>/)
    expect(html).toMatch(/>3,8<\/td>/)
    expect(html).not.toMatch(/van (?:9|10)\b/)
    expect(html).not.toContain('Toen gemiddeld')
    expect(html).not.toContain('Gemiddeld 4,1')
  })

  it('gives a month with too few participants a dash that a screen reader says as no average', async () => {
    const html = await render()

    expect(html).toMatch(/<td[^>]*><span aria-hidden="true">–<\/span><span class="hf-visually-hidden">geen gemiddelde/)
  })

  it('holds no form and nothing personal for a visitor without a quiz this month', async () => {
    loadMonthQuiz.mockResolvedValue(undefined)
    const html = await render()

    expect(html).not.toContain('<form')
    expect(html).not.toContain('<input')
  })
})

describe('the months of the editors that are over', () => {
  const editors = (id: number, year: number, month: number) => ({
    averageTenths: undefined,
    id,
    month,
    questions: 10,
    source: 'redactie',
    year,
  })
  const figures = (participants: number, total: number) => ({ allRight: 2, chosen: {}, participants, total })

  beforeEach(() => {
    loadArchive.mockResolvedValue([
      editors(21, 2026, 10),
      editors(20, 2026, 9),
      { ...editors(1, 2003, 5), averageTenths: 41, source: 'oude-fansite' },
    ])
    closedFigures.mockResolvedValue(
      new Map([
        [20, figures(4, 30)],
        [21, figures(8, 52)],
      ]),
    )
  })

  it('shows the last one beside the game as "Vorige ronde" to a supporter, with a link to the right answers', async () => {
    currentSupporter.mockResolvedValue(supporter)
    findEntry.mockResolvedValueOnce(undefined).mockResolvedValueOnce({ score: 7 })
    const html = await render()

    expect(html).toMatch(/<h2[^>]*>Vorige ronde<\/h2>/)
    expect(html).toContain('Fankwis oktober: ')
    expect(html).toMatch(/jij had <span class="[^"]*hf-tag-highlight">7 van 10<\/span>/)
    expect(html).toContain('Gemiddeld 6,5, van 8 fans.')
    expect(html).toContain('Goede antwoorden van <span class="hf-icon-word">oktobe')
    expect(html).toContain('href="/fans/fankwis/2026-10"')
    expect(html).not.toContain('Uitslag van oktober 2026')
    expect(html).not.toContain('Vragen uit het archief')
  })

  it('shows a visitor no "Vorige ronde", but "In cijfers" and "Spelregels"', async () => {
    const html = await render()

    expect(html).not.toContain('Vorige ronde')
    expect(html).toMatch(/<h2[^>]*>In cijfers<\/h2>/)
    expect(html).toContain('42')
    expect(html).toContain('2.052')
    expect(html.indexOf('In cijfers')).toBeLessThan(html.indexOf('Spelregels'))
  })

  it('lists them between the old months, the newest year first, with the average from five on', async () => {
    const html = await render()

    expect(html).toMatch(/<h2[^>]*>Fankwis van toen<\/h2>/)
    expect(html.indexOf('>2026<')).toBeLessThan(html.indexOf('>2003<'))
    expect(html).toContain('href="/fans/fankwis/2026-09"')
    expect(html).toMatch(/>6,5<\/td>/)
    expect(html).toMatch(/>4,1<\/td>/)
    // September has four participants, so it has no average.
    expect(html).toMatch(/<td[^>]*><span aria-hidden="true">–<\/span>/)
  })

  it('writes the participants from 1.000 with a point (#1760)', async () => {
    currentSupporter.mockResolvedValue(supporter)
    closedFigures.mockResolvedValue(new Map([[21, { ...figures(1200, 7800), allRight: 1100 }]]))
    const html = await render()

    expect(html).toContain('van 1.200 fans')
  })

  it('shows only the number of participants of a last month with fewer than five', async () => {
    currentSupporter.mockResolvedValue(supporter)
    closedFigures.mockResolvedValue(new Map([[21, figures(1, 7)]]))
    const html = await render()

    expect(html).toContain('1 deelnemer.')
    expect(html).not.toContain('Gemiddeld 7')
  })
})

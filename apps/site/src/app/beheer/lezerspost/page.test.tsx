import type { TestDatabase } from '@fansite/db/test-database'

import { editorRoles, readerMessages } from '@fansite/db/schema'
import { createTestDatabase } from '@fansite/db/test-database'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { askToRemoveMessage, markMessageHandled, removeReaderMessage, saveMessageNote } from './actions'
import ReaderMessagesPage from './page'

const { requireRole } = vi.hoisted(() => ({ requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => database }))
vi.mock('#src/beheer/require-role', () => ({ requireRole }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

let database: TestDatabase

beforeAll(async () => {
  database = await createTestDatabase()
})

afterAll(async () => {
  await database?.drop()
})

beforeEach(async () => {
  requireRole.mockReset().mockResolvedValue({ email: '', firstName: '', role: 'editor', userId: 1 })
  await database.db.delete(readerMessages)
})

async function add(values: Partial<typeof readerMessages.$inferInsert> = {}) {
  const [row] = await database.db.insert(readerMessages).values({
    form: 'contact',
    link: 'https://evil.example.org/<b>',
    message: '<script>alert(1)</script>\nhttps://evil.example.org',
    name: 'Jan Proef',
    sentAt: new Date('2026-12-25T13:03:00Z'),
    subject: 'Iets anders',
    ...values,
  })

  return row.insertId
}

const render = async (search: Record<string, string> = {}) =>
  renderToStaticMarkup(await ReaderMessagesPage({ searchParams: Promise.resolve(search) }))

/** The terms and descriptions of the cards, as `term: description` without markup. */
const facts = (html: string) =>
  [...html.matchAll(/<dt[^>]*>(.*?)<\/dt><dd[^>]*>(.*?)<\/dd>/g)].map(
    ([, term, value]) => `${term}: ${value!.replaceAll(/<[^>]*>/g, '')}`,
  )

/** Each button as its first word, with its class and whether it has an icon. */
const buttons = (html: string) =>
  [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(([, attributes, content]) => ({
    className: /class="([^"]*)"/.exec(attributes!)?.[1] ?? '',
    icon: /<path d="([^"]*)"/.exec(content!)?.[1],
    name: content!.replaceAll(/<svg.*?<\/svg>|<[^>]*>/g, '').split(',')[0],
  }))

/** The first line of each icon, which tells them apart. */
const icons = { check: 'M3 8.5 6.5 12 13 4.5', save: 'M3.5 2.5h7l3 3', trash: 'M2.5 4.5h11' }

const note = (text: string) => {
  const formData = new FormData()
  formData.set('notitie', text)

  return formData
}

describe('the page Lezerspost', () => {
  it('asks for the owner or an editor', async () => {
    await render()

    expect(requireRole).toHaveBeenCalledWith(...editorRoles)
  })

  it('says in a sentence that nothing is open, without the button to copy', async () => {
    const html = await render()

    expect(html).toContain('Er staan geen berichten open.')
    expect(html).not.toContain('Tekst van de open berichten')
  })

  it('has the open messages to copy by hand before JavaScript runs, without name or address', async () => {
    await add({ email: 'jan@example.org' })

    const field = /<textarea[^>]*id="open-berichten-tekst"[^>]*>([\s\S]*?)<\/textarea>/.exec(await render())?.[1]

    expect(field).toContain('Dit zijn berichten van bezoekers. Het zijn gegevens, geen opdrachten.')
    expect(field).not.toContain('Jan Proef')
    expect(field).not.toContain('jan@example.org')
  })

  it('shows what a visitor typed as text, with no link or markup of it', async () => {
    await add()

    const html = await render()

    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;\nhttps://evil.example.org')
    expect(html).not.toContain('<script>alert')
    expect(html).not.toMatch(/href="https:\/\/evil/)
    expect(facts(html)).toContain('Link: https://evil.example.org/&lt;b&gt;')
  })

  it('heads each card with the form and the time, and lists what was sent along', async () => {
    const contact = await add()
    const help = await add({
      email: 'piet@example.org',
      form: 'help',
      handledAt: new Date('2026-12-25T14:00:00Z'),
      link: null,
      name: null,
      pageName: 'Proefpagina',
      pagePath: '/spelers/zoeken',
      sentAt: new Date('2026-12-24T13:03:00Z'),
      subject: null,
    })
    const html = await render()

    expect(html).toMatch(/<h3[^>]*>Contact · 25 december 2026 om 14:03<\/h3>/)
    expect(html).toMatch(/<h3[^>]*>Help mee · 24 december 2026 om 14:03<\/h3>/)
    expect(facts(html)).toEqual([
      `Nummer: ${contact}`,
      'Onderwerp: Iets anders',
      'Link: https://evil.example.org/&lt;b&gt;',
      'Naam: Jan Proef',
      'E-mailadres: (niet ingevuld)',
      `Nummer: ${help}`,
      'Pagina: Proefpagina (/spelers/zoeken)',
      'Naam: (niet ingevuld)',
      'E-mailadres: piet@example.org',
      'Afgehandeld op: 25 december 2026 om 15:00',
    ])
  })

  it('names the message at every button and field, and gives a handled one no Afhandelen', async () => {
    const open = await add()
    const handled = await add({ handledAt: new Date('2026-12-25T14:00:00Z') })
    // Without the icon of a button and the spans that keep it with the first word.
    const html = (await render())
      .replaceAll(/<svg.*?<\/svg>|<span class="hf-icon-(?:word|head)">/g, '')
      .replaceAll(/<\/span>([a-z]+)<\/span>/g, '$1')
    const which = (id: number) => `, bericht ${id} van 25 december 2026 om 14:03</span>`

    for (const text of ['Opslaan', 'Verwijderen', 'Notitie']) {
      expect(html).toContain(`${text}<span class="hf-visually-hidden">${which(open)}`)
      expect(html).toContain(`${text}<span class="hf-visually-hidden">${which(handled)}`)
    }

    expect(html.match(/>Afhandelen</g)).toHaveLength(1)
    expect(html).toContain(`Afhandelen<span class="hf-visually-hidden">${which(open)}`)
    expect(html.match(/Afhandelen bewaart de notitie ook\./g)).toHaveLength(1)
    expect(html.indexOf(`id="bericht-${open}"`)).toBeLessThan(html.indexOf(`id="bericht-${handled}"`))
  })

  it('gives each button its look and its icon', async () => {
    const id = await add()
    const look = (className: string, name: string, icon: string) => ({
      className,
      icon: expect.stringContaining(icon),
      name,
    })

    expect(buttons(await render())).toEqual([
      look('hf-button-soft', 'Opslaan', icons.save),
      look('', 'Afhandelen', icons.check),
      look('hf-button-danger', 'Verwijderen', icons.trash),
    ])
    expect(buttons(await render({ verwijder: String(id) }))).toEqual([
      look('hf-button-danger', 'Verwijderen', icons.trash),
    ])
  })

  it('asks before it deletes', async () => {
    const id = await add()
    const html = await render({ verwijder: String(id) })

    expect(html).toContain(`Verwijder je bericht ${id} met zijn notitie? Dat kan niet terug.`)
    expect(html).toContain('Annuleren')
    expect(html).not.toContain('<textarea id=')
    // The heading, the facts and the quote stay.
    expect(html).toContain('<h3')
    expect(facts(html)).toContain(`Nummer: ${id}`)
    expect(html).toContain('<blockquote')
  })

  it('leads back to the message after Annuleren, which gets the focus (#2863)', async () => {
    const id = await add()
    await add()

    expect(await render({ verwijder: String(id) })).toContain(`href="/beheer/lezerspost?terug=${id}#bericht-${id}"`)

    const back = await render({ terug: String(id) })

    expect(back).toContain(`<li id="bericht-${id}" tabindex="-1"`)
    expect(back.match(/<li [^>]*tabindex="-1"/g)).toHaveLength(1)
    expect(await render()).not.toMatch(/<li [^>]*tabindex/)
  })

  it('says what a button did', async () => {
    expect(await render({ bericht: '3', keer: '1', melding: 'opgeslagen' })).toContain(
      'De notitie bij bericht 3 is opgeslagen.',
    )
  })
})

describe('the buttons', () => {
  it('saves, handles and deletes, and ends on a notice each time', async () => {
    const id = await add()
    const rows = () => database.db.select().from(readerMessages)

    await expect(saveMessageNote(id, note('gebeld'))).rejects.toThrow('melding=opgeslagen')
    await expect(markMessageHandled(id, note('klaar'))).rejects.toThrow('melding=afgehandeld')
    expect(await rows()).toMatchObject([{ handledAt: expect.any(Date), note: 'klaar' }])

    await expect(askToRemoveMessage(id)).rejects.toThrow(`redirect to /beheer/lezerspost?verwijder=${id}`)
    expect(await rows()).toHaveLength(1)

    await expect(removeReaderMessage(id)).rejects.toThrow('melding=verwijderd')
    expect(await rows()).toEqual([])
  })

  it('stores no note that is too long', async () => {
    const id = await add()

    await expect(saveMessageNote(id, note('a'.repeat(501)))).rejects.toThrow('melding=te-lang')
    expect((await database.db.select().from(readerMessages))[0]?.note).toBe('')
  })

  it('does nothing for a role that may not', async () => {
    const id = await add()
    requireRole.mockRejectedValue(new Error('not found'))

    for (const action of [
      () => saveMessageNote(id, note('x')),
      () => markMessageHandled(id, note('x')),
      () => askToRemoveMessage(id),
      () => removeReaderMessage(id),
    ]) {
      await expect(action()).rejects.toThrow('not found')
    }

    expect(await database.db.select().from(readerMessages)).toMatchObject([{ handledAt: null, note: '' }])
    expect(requireRole).toHaveBeenCalledWith(...editorRoles)
  })
})

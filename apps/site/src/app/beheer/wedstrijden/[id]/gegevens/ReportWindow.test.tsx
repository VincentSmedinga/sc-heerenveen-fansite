// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ReportPreviewMatch } from '#src/beheer/report-preview'

import { draftKey } from '#src/beheer/report-draft'
import {
  emptyRow,
  emptySide,
  noFormation,
  type ReportFormState,
  type ReportValues,
  type Row,
} from '#src/beheer/report-fields'
import { reportChannelName } from '#src/beheer/report-window'

import { ReportDraftNotice, ReportFormProvider } from './ReportForm'
import { ReportWorkspace } from './ReportPreview'
import { ReportWindowLink, ReportWindowPreview, ReportWindowShortcuts } from './ReportWindow'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const squad = Array.from({ length: 13 }, (_, index) => ({
  id: index + 1,
  name: `Speler ${index + 1}`,
  searchTerm: `Speler ${index + 1}`,
  shirtNumber: index + 1,
}))
const player = (keuze: string): Row => ({ ...emptyRow('speler'), keuze, rol: 'basis' })
const values: ReportValues = {
  bron: '',
  formatie: { wij: { eigen: '', keuze: '4-3-3' }, zij: noFormation() },
  ruststand: { wij: '', zij: '' },
  status: 'bezig',
  tegenstander: 'nee',
  wij: {
    ...emptySide(),
    doelpunt: [{ ...emptyRow('doelpunt'), minuut: '12', speler: 'wij-9' }],
    speler: squad.slice(0, 11).map((one) => player(String(one.id))),
  },
  zij: emptySide(),
}
/** The same report with the goal in another minute. */
const goalAt = (minute: string): ReportValues => ({
  ...values,
  wij: { ...values.wij, doelpunt: [{ ...values.wij.doelpunt[0]!, minuut: minute }] },
})
const preview: ReportPreviewMatch = {
  afterNinety: null,
  extraTime: false,
  facts: [{ label: 'Competitie', value: 'Eredivisie' }],
  home: true,
  opponent: 'Testclub',
  penalties: null,
}
const state = (of: ReportValues, version = 0): ReportFormState => ({ errors: {}, values: of, version, warnings: {} })

const form = ({ answer = values, matchId = 7, saved = values } = {}) => (
  <ReportFormProvider
    action={() => Promise.resolve(state(answer, 1))}
    choices={{
      home: true,
      matchHref: '/beheer/wedstrijden/7',
      matchId,
      opponent: 'Testclub',
      preview,
      series: null,
      showDelay: 'binnen vijf minuten',
      squad,
    }}
    initial={state(saved)}
    title="Dit is nog niet af"
  >
    <ReportWindowLink href={`/beheer/wedstrijden/${matchId}/gegevens/voorbeeld`} />
    <ReportDraftNotice />
    <ReportWorkspace />
  </ReportFormProvider>
)

const own = (matchId = 7) => (
  <ReportWindowPreview
    formHref={`/beheer/wedstrijden/${matchId}/gegevens`}
    match={preview}
    matchId={matchId}
    saved={values}
    squad={squad}
  />
)

const follows = 'Loopt mee met het formulier in je andere venster. Nog niet opgeslagen.'
const closed = 'Het formulier is niet open. Dit zijn de opgeslagen wedstrijdgegevens.'
const field = (container: HTMLElement, name: string) => container.querySelector(`[name="${name}"]`) as HTMLInputElement
const text = (view: { container: HTMLElement }) => view.container.textContent ?? ''
/** Lets the messages that are under way arrive. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)))

describe('the link to the preview in a window of its own', () => {
  it('is a real link that opens a new window, and says so', () => {
    const view = render(form())
    const link = view.getByRole('link', { name: 'Voorbeeld in nieuw venster' })

    expect(link.getAttribute('href')).toBe('/beheer/wedstrijden/7/gegevens/voorbeeld')
    expect(link.getAttribute('target')).toBe('_blank')
    // The icon is decoration: the name says the new window, and says it once.
    expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('opens a window of its own on a plain click, and leaves the link to do it when that is blocked', () => {
    const own = { focus: vi.fn() } as unknown as Window
    const open = vi.spyOn(window, 'open').mockReturnValueOnce(own).mockReturnValueOnce(null)
    const view = render(form())
    const link = view.getByRole('link', { name: 'Voorbeeld in nieuw venster' })

    // `fireEvent` says false when the default, following the link, was prevented.
    expect(fireEvent.click(link)).toBe(false)
    expect(open).toHaveBeenCalledWith(
      '/beheer/wedstrijden/7/gegevens/voorbeeld',
      'fansite-voorbeeld',
      expect.stringContaining('popup'),
    )
    expect(own.focus).toHaveBeenCalled()
    expect(fireEvent.click(link)).toBe(true)
    expect(fireEvent.click(link, { metaKey: true })).toBe(true)
    expect(open).toHaveBeenCalledTimes(2)
    open.mockRestore()
  })

  it('gives every match the same window, so a click for another match loads it there', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window)
    const view = render(form())

    fireEvent.click(view.getByRole('link', { name: 'Voorbeeld in nieuw venster' }))
    view.unmount()

    const other = render(form({ matchId: 8 }))

    fireEvent.click(other.getByRole('link', { name: 'Voorbeeld in nieuw venster' }))
    expect(open.mock.calls.map(([href, name]) => [href, name])).toEqual([
      ['/beheer/wedstrijden/7/gegevens/voorbeeld', 'fansite-voorbeeld'],
      ['/beheer/wedstrijden/8/gegevens/voorbeeld', 'fansite-voorbeeld'],
    ])
    open.mockRestore()
  })

  it('is not there without JavaScript', () => {
    expect(renderToStaticMarkup(form())).not.toContain('Voorbeeld in nieuw venster')
  })
})

describe('the preview in a window of its own', () => {
  it('shows the saved report and a link to the form without JavaScript, with one h1', () => {
    const html = renderToStaticMarkup(own())

    expect(html).toContain(closed)
    expect(html).toContain('href="/beheer/wedstrijden/7/gegevens"')
    expect(html.match(/<h1/gu)).toHaveLength(1)
    expect(html).toContain('minuut 12')
  })

  it('follows a change in the form, and says so', async () => {
    const opened = render(own())
    const editor = render(form())

    await waitFor(() => expect(text(opened)).toContain(follows))
    fireEvent.change(field(editor.container, 'doelpunt-wij-1-minuut'), { target: { value: '33' } })

    await waitFor(() => expect(text(opened)).toContain('minuut 33'))
    expect(opened.queryByRole('link', { name: 'Wedstrijdgegevens invullen' })).toBeNull()
  })

  it('gets the values of an open form when it opens later', async () => {
    const editor = render(form())

    fireEvent.change(field(editor.container, 'doelpunt-wij-1-minuut'), { target: { value: '44' } })
    const opened = render(own())

    await waitFor(() => expect(text(opened)).toContain('minuut 44'))
    expect(text(opened)).toContain(follows)
  })

  it('follows input that Herstel puts back, and the answer of the server after a button', async () => {
    localStorage.setItem(draftKey(7), JSON.stringify({ savedAt: Date.now(), values: goalAt('55') }))
    const opened = render(own())
    const editor = render(form({ answer: goalAt('66') }))

    fireEvent.click(editor.getByRole('button', { name: 'Herstel' }))
    await waitFor(() => expect(text(opened)).toContain('minuut 55'))

    fireEvent.click(editor.getAllByRole('button', { name: 'Wissel toevoegen' })[0]!)
    await waitFor(() => expect(text(opened)).toContain('minuut 66'))
  })

  it('shows the saved report of the form that closed, with the link to the form again', async () => {
    const opened = render(own())
    const editor = render(form({ saved: goalAt('77') }))

    await waitFor(() => expect(text(opened)).toContain('minuut 77'))
    fireEvent.change(field(editor.container, 'doelpunt-wij-1-minuut'), { target: { value: '88' } })
    await waitFor(() => expect(text(opened)).toContain('minuut 88'))
    editor.unmount()

    await waitFor(() => expect(text(opened)).toContain(closed))
    // The preview is built a render after the line above it (`useDeferredValue`).
    await waitFor(() => expect(text(opened)).toContain('minuut 77'))
    expect(opened.getByRole('link', { name: 'Wedstrijdgegevens invullen' })).not.toBeNull()
  })

  it('knows that a form goes away with its page, and that it is back with the page', async () => {
    const opened = render(own())

    render(form())
    await waitFor(() => expect(text(opened)).toContain(follows))

    fireEvent(window, new Event('pagehide'))
    await waitFor(() => expect(text(opened)).toContain(closed))

    fireEvent(window, new Event('pageshow'))
    await waitFor(() => expect(text(opened)).toContain(follows))
  })

  it('keeps following when one of two forms of the match closes', async () => {
    const opened = render(own())
    const first = render(form())

    render(form())
    await settle()
    first.unmount()
    await settle()

    expect(text(opened)).toContain(follows)
  })

  it('never follows the form of another match', async () => {
    const opened = render(own(8))
    const editor = render(form({ matchId: 7 }))

    fireEvent.change(field(editor.container, 'doelpunt-wij-1-minuut'), { target: { value: '33' } })
    await settle()

    expect(text(opened)).toContain(closed)
    expect(text(opened)).not.toContain('minuut 33')
  })

  it('has no live region, stores nothing and asks the server nothing, and closing it leaves the form', async () => {
    const stored = vi.spyOn(Storage.prototype, 'setItem')
    const fetched = vi.spyOn(globalThis, 'fetch')
    const opened = render(own())
    const editor = render(form())

    await waitFor(() => expect(text(opened)).toContain(follows))
    expect(opened.container.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull()
    opened.unmount()
    await settle()

    expect(field(editor.container, 'doelpunt-wij-1-minuut').value).toBe('12')
    expect(stored).not.toHaveBeenCalled()
    expect(fetched).not.toHaveBeenCalled()
    stored.mockRestore()
    fetched.mockRestore()
  })

  it('takes a channel with the number of the match in its name', () => {
    expect(reportChannelName(7)).not.toBe(reportChannelName(8))
  })
})

describe('the bar "Op deze pagina:" of the window of the preview', () => {
  const full: ReportPreviewMatch = {
    ...preview,
    penalties: { against: 0, for: 1 },
    quotes: {
      quotes: [{ screenName: 'Fan1', text: 'Verzonnen.', url: 'https://forum.heerenveen.org/1' }],
      thread: null,
    },
  }
  const shootout: ReportValues = {
    ...values,
    wij: { ...values.wij, serie: [{ ...emptyRow('serie'), uitkomst: 'raak' }] },
  }
  const window = (saved: ReportValues) => (
    <>
      <ReportWindowShortcuts formHref="/f" match={full} matchId={7} saved={saved} squad={squad} />
      <ReportWindowPreview formHref="/f" match={full} matchId={7} saved={saved} squad={squad} />
    </>
  )
  const links = (view: { container: HTMLElement }) =>
    [...view.container.querySelectorAll('a.hf-page-shortcuts-link')].map((link) => link.getAttribute('href') ?? '')

  it('links to each card of the preview from five cards on, and follows the form', async () => {
    const view = render(window(shootout))

    expect(links(view)).toEqual([
      '#voorbeeld-opstelling',
      '#voorbeeld-verloop',
      '#voorbeeld-strafschoppenserie',
      '#voorbeeld-citaten',
      '#voorbeeld-gegevens',
    ])

    for (const link of links(view)) {
      expect(view.container.querySelector(link)).not.toBeNull()
    }

    const channel = new BroadcastChannel(reportChannelName(7))

    channel.postMessage({ changed: undefined, type: 'values', values })
    await waitFor(() => expect(links(view)).toEqual([]))
    channel.close()
  })

  it('has no bar with fewer than five cards', () => {
    expect(links(render(window(values)))).toEqual([])
  })
})

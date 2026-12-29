import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ReportPreviewPage from '#src/app/beheer/wedstrijden/[id]/gegevens/voorbeeld/page'
import { emptyRow, emptySide, noFormation } from '#src/beheer/report-fields'

import PreviewShortcuts from './page'

const { findReportScreen, requireRole } = vi.hoisted(() => ({ findReportScreen: vi.fn(), requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/beheer/match-reports', () => ({
  findReportScreen,
  valuesOfReport: () => ({
    bron: '',
    formatie: { wij: noFormation(), zij: noFormation() },
    ruststand: { wij: '', zij: '' },
    status: 'bezig',
    tegenstander: 'nee',
    wij: { ...emptySide(), serie: [{ ...emptyRow('serie'), uitkomst: 'raak' }] },
    zij: emptySide(),
  }),
}))
// A match with quotes and facts: with the line-up and the course that makes four cards, and the
// shoot-out the fifth.
vi.mock('#src/beheer/report-preview-match', () => ({
  previewMatchOf: () => ({
    afterNinety: null,
    extraTime: false,
    facts: [{ label: 'Competitie', value: 'KNVB Beker' }],
    home: true,
    opponent: 'Testclub',
    penalties: { against: 3, for: 4 },
    quotes: {
      quotes: [{ screenName: 'Fan1', text: 'Verzonnen.', url: 'https://forum.heerenveen.org/1' }],
      thread: null,
    },
  }),
}))
vi.mock('#src/beheer/club-colour', () => ({ findClubColour: () => Promise.resolve(undefined) }))
vi.mock('#src/match-quotes-read', () => ({ readMatchQuotes: () => Promise.resolve(undefined) }))
vi.mock('#src/beheer/require-role', () => ({ requireRole, sessionToken: () => Promise.resolve(undefined) }))
vi.mock('#src/beheer/AdminBar', () => ({ AdminBar: () => null }))

beforeEach(() => {
  findReportScreen.mockReset()
  requireRole.mockReset()
})

/** What the slot draws under the bar of the admin. */
const bar = async (id: string) => (await PreviewShortcuts({ params: Promise.resolve({ id }) })).props.children[1]

describe('the bar of the window of the preview', () => {
  it('asks for the roles of the page, and reads nothing for another', async () => {
    requireRole.mockRejectedValue(new Error('NEXT_NOT_FOUND'))

    expect(await bar('5')).toBeNull()
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor')
    expect(findReportScreen).not.toHaveBeenCalled()
  })

  it('links to each card of the saved report', async () => {
    findReportScreen.mockResolvedValue({ goals: [], match: { id: 5 }, report: {}, squad: [] })
    const params = Promise.resolve({ id: '5' })

    const page = renderToStaticMarkup(await ReportPreviewPage({ params }))

    // The headings of a preview are not h2 elements, so `expectShortcuts` does not see them.
    const links = [...renderToStaticMarkup(await bar('5')).matchAll(/<a [^>]*?href="#([^"]+)"/g)].map(([, id]) => id!)
    const places = links.map((id) => page.indexOf(`id="${id}"`))

    expect(links).toHaveLength(5)
    expect(places.every((place) => place > 0)).toBe(true)
    expect(places).toEqual([...places].sort((a, b) => a - b))
  })

  it('has no bar without the match', async () => {
    expect(await bar('5')).toBeNull()
    expect(await bar('x')).toBeNull()
  })
})

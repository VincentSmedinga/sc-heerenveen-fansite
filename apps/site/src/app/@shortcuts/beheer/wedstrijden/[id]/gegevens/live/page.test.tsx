import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import LiveShortcuts, { liveShortcuts } from './page'

const { findRecordScreen, mayEditRecords } = vi.hoisted(() => ({ findRecordScreen: vi.fn(), mayEditRecords: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/beheer/may-edit-records', () => ({ mayEditRecords }))
vi.mock('#src/beheer/match-records', () => ({ findRecordScreen }))
vi.mock('#src/beheer/AdminBar', () => ({ AdminBar: () => <nav aria-label="Beheer" /> }))

beforeEach(() => {
  findRecordScreen.mockReset()
  mayEditRecords.mockReset().mockResolvedValue(true)
})

const render = async (id: string) => renderToStaticMarkup(await LiveShortcuts({ params: Promise.resolve({ id }) }))

describe('the bar of the quick screen', () => {
  it('keeps the bar of the admin and jumps to the forms and the events', async () => {
    findRecordScreen.mockResolvedValue({ record: { appearances: [{ id: 1 }] } })

    const html = await render('5')

    expect(html).toContain('aria-label="Beheer"')
    expect(html).toContain('Op deze pagina:')
    expect([...html.matchAll(/href="(#[^"]+)"/gu)].map(([, href]) => href)).toEqual(
      liveShortcuts.map(({ href }) => href),
    )
    expect(liveShortcuts.map(({ label }) => label)).toEqual(['Doelpunt', 'Kaart', 'Wissel', 'Gebeurtenissen'])
  })

  it('has no jumps for a record without players, or without a record', async () => {
    findRecordScreen.mockResolvedValue({ record: { appearances: [] } })
    expect(await render('5')).not.toContain('Op deze pagina:')
    findRecordScreen.mockResolvedValue({ record: undefined })
    expect(await render('5')).not.toContain('Op deze pagina:')
    expect(await render('x')).not.toContain('Op deze pagina:')
  })

  it('has no jumps for who may not open the page, and reads no record for them', async () => {
    mayEditRecords.mockResolvedValue(false)
    findRecordScreen.mockResolvedValue({ record: { appearances: [{ id: 1 }] } })

    expect(await render('5')).not.toContain('Op deze pagina:')
    expect(findRecordScreen).not.toHaveBeenCalled()
  })
})

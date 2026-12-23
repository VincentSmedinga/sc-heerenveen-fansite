import { beforeEach, describe, expect, it, vi } from 'vitest'

import PreviewShortcuts from './page'

const { findReportScreen, requireRole } = vi.hoisted(() => ({ findReportScreen: vi.fn(), requireRole: vi.fn() }))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/beheer/match-reports', () => ({ findReportScreen, valuesOfReport: vi.fn() }))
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

  it('has no bar without the match', async () => {
    expect(await bar('5')).toBeNull()
    expect(await bar('x')).toBeNull()
  })
})

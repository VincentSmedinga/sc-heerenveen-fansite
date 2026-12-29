import { beforeEach, describe, expect, it, vi } from 'vitest'

const listClubRecords = vi.fn()

vi.mock('./database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('@fansite/db/queries', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  listClubRecords,
}))

// A new module for each test, so the cache of the records of an earlier test is gone.
const load = async () => (await import('./opponents')).clubPageAddress

beforeEach(() => {
  vi.resetModules()
  listClubRecords.mockReset()
})

describe('clubPageAddress (#2908)', () => {
  it('gives the address of a club that has a page', async () => {
    listClubRecords.mockResolvedValue([{ slug: 'testdorp-fc' }])

    expect(await (await load())('testdorp-fc')).toBe('/tegenstanders/testdorp-fc')
  })

  it('gives nothing for a slug that no club page has', async () => {
    listClubRecords.mockResolvedValue([{ slug: 'testdorp-fc' }])

    expect(await (await load())('voorbeeld-united')).toBeUndefined()
  })

  it('gives nothing, and logs why, when the clubs cannot be read', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})

    listClubRecords.mockRejectedValue(new Error('down'))

    expect(await (await load())('testdorp-fc')).toBeUndefined()
    expect(logged).toHaveBeenCalledWith(expect.stringContaining('down'))
    logged.mockRestore()
  })
})

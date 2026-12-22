import { describe, expect, it, vi } from 'vitest'

import { getReportAddressesInTurn } from './report-addresses-in-turn'
import { getReportAddresses } from './report-data'

vi.mock('./report-data', () => ({ getReportAddresses: vi.fn() }))

describe('the addresses of the matches, one season at a time (#2406)', () => {
  it('goes on with the next season when one can not be read', async () => {
    const addresses = new Map([['Eredivisie|1', '/wedstrijden/2002-03/2002-10-10-testclub']])

    vi.mocked(getReportAddresses).mockRejectedValueOnce(new Error('geen database')).mockResolvedValueOnce(addresses)

    const first = getReportAddressesInTurn('2001/02')
    const second = getReportAddressesInTurn('2002/03')

    await expect(first).rejects.toThrow('geen database')
    await expect(second).resolves.toBe(addresses)
  })
})

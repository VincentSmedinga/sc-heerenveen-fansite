import { describe, expect, it, vi } from 'vitest'

import { getRecordAddressesInTurn } from './record-addresses-in-turn'
import { getRecordAddresses } from './record-data'

vi.mock('./record-data', () => ({ getRecordAddresses: vi.fn() }))

describe('the addresses of the matches, one season at a time (#2406)', () => {
  it('goes on with the next season when one can not be read', async () => {
    const addresses = new Map([['Eredivisie|1', '/wedstrijden/2002-03/2002-10-10-testclub']])

    vi.mocked(getRecordAddresses).mockRejectedValueOnce(new Error('geen database')).mockResolvedValueOnce(addresses)

    const first = getRecordAddressesInTurn('2001/02')
    const second = getRecordAddressesInTurn('2002/03')

    await expect(first).rejects.toThrow('geen database')
    await expect(second).resolves.toBe(addresses)
  })
})

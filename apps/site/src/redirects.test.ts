import { describe, expect, it } from 'vitest'

import config from '../next.config'

describe('the redirects of pages (#2268)', () => {
  it('sends the old page with the rules of all games for good to the rules of Foarsizzing, in one step', async () => {
    const redirects = (await config.redirects?.()) ?? []
    const rule = redirects.find(({ source }) => source === '/fans/spelregels')

    expect(rule).toEqual({ destination: '/fans/foarsizzing/spelregels', permanent: true, source: '/fans/spelregels' })
    // No second redirect starts where this one ends.
    expect(redirects.map(({ source }) => source)).not.toContain('/fans/foarsizzing/spelregels')
  })
})

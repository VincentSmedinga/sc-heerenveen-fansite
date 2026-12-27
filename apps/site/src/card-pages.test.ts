import { describe, expect, it } from 'vitest'

import { cardPagesOf } from './card-pages'

describe('cardPagesOf', () => {
  it('names the English page for 2009/10 and the page of the club for the others, once each', () => {
    expect(cardPagesOf(['2010/11', '2009/10', '2010/11']).map(({ href, name }) => [href, name])).toEqual([
      [
        'https://en.wikipedia.org/wiki/2009%E2%80%9310_SC_Heerenveen_season',
        'sc Heerenveen in het seizoen 2009/10 (Engelse Wikipedia)',
      ],
      [
        'https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_2010/11_(mannen)',
        'Sc Heerenveen in het seizoen 2010/11 (mannen)',
      ],
    ])
  })
})

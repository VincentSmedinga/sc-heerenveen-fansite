import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { HattricksCard } from './AllTimePlayersCards'

// The closed block of the card Hattricks says how many there are (#1761). The card is made up.

const summaryOf = (total: number) =>
  /<summary>(.*?)<\/summary>/s
    .exec(
      renderToStaticMarkup(
        <HattricksCard
          competition="all"
          hattricks={{ list: [], top: [], total }}
          matches={[]}
          reportHrefs={new Map()}
        />,
      ),
    )?.[1]
    ?.replaceAll(/<[^>]*>/g, '')

describe('HattricksCard', () => {
  it('names the block after the one hattrick, or after all of them', () => {
    expect(summaryOf(1)).toBe('De hattrick')
    expect(summaryOf(2)).toBe('Alle 2 hattricks')
  })
})

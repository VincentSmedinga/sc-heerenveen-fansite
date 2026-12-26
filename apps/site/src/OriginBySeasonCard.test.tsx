// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { OriginBySeasonCard } from './OriginBySeasonCard'

afterEach(cleanup)

describe('OriginBySeasonCard', () => {
  const season = { foreign: 0, incomplete: false }

  it('has a dash for each figure of a season without a player with a country, and says why', () => {
    const { container } = render(
      <OriginBySeasonCard
        origin={{
          missing: 2,
          players: 4,
          seasons: [
            { ...season, known: 0, season: '1990/91', share: undefined },
            { ...season, known: 2, season: '1991/92', share: 0 },
          ],
        }}
        seasonHref={() => undefined}
      />,
    )

    const cells = [...container.querySelectorAll('tbody tr')].map((row) =>
      [...row.querySelectorAll('td')].map((cell) => cell.textContent),
    )

    // The newest first: a known 0 stays a 0.
    expect(cells).toEqual([
      ['2', '0', '0%'],
      ['–niet bekend', '–niet bekend', '–niet bekend'],
    ])
    expect(container.textContent).toContain('Een streepje: van dat seizoen kennen we van geen speler het land.')
  })
})

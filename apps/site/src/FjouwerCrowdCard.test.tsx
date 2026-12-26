import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FjouwerCrowdCard } from './FjouwerCrowdCard'

// The most chosen players are a ranking, so the card draws bars only when the shares really
// differ (#2650). Every name is made up.

const cardOf = (percentages: number[]) =>
  renderToStaticMarkup(
    <FjouwerCrowdCard
      crowd={{
        count: 40,
        players: percentages.map((percentage, index) => ({ name: `Speler ${index + 1}`, percentage })),
      }}
    />,
  )

describe('the card Fjouwer', () => {
  it('has no bars when the shares are close, and keeps the names and shares', () => {
    const html = cardOf([60, 55, 50])

    expect(html).not.toContain('hf-bar-list-track')
    expect(html).toContain('Speler 3')
    expect(html).toContain('50%')
  })

  it('has bars when the last share is at most three quarters of the first', () => {
    expect(cardOf([60, 40, 30])).toContain('hf-bar-list-track')
  })
})

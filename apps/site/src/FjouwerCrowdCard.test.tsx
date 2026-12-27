import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FjouwerCrowdCard } from './FjouwerCrowdCard'

// The most chosen players are a ranking, and a share of the fans is a part of a known whole,
// so the card always draws bars (#2787). Every name is made up.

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
  it('has bars when the shares are close, as long as their share of all fans', () => {
    const html = cardOf([60, 55, 50])

    expect(html).toContain('--hf-bar-list-share:50')
    expect(html).toContain('Speler 3')
    expect(html).toContain('50%')
  })

  it('has a bar with one name', () => {
    expect(cardOf([87.5])).toContain('--hf-bar-list-share:87.5')
  })
})

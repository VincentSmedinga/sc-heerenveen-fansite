import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PreviewScorersCard } from './MatchPreviewViews'

// The list "Het vaakst" of the card Onze schutters with a group too large for its top five
// (#2611).

const scorer = (index: number, goals: number) => ({
  givenName: 'Jan',
  goals,
  href: undefined,
  id: `player:${index}`,
  last: 2020,
  name: `Jan Proef${index}`,
  personId: null,
  sortName: `Proef${index}`,
  surname: `Proef${index}`,
})

const cardOf = (shown: number, left: number) =>
  renderToStaticMarkup(
    <PreviewScorersCard
      home
      name="Testclub"
      place={undefined}
      scorers={{
        mostOften: {
          left: Array.from({ length: left }, (_, index) => scorer(index + 10, 1)),
          shown: Array.from({ length: shown }, (_, index) => scorer(index, 3)),
        },
        squad: [],
      }}
    />,
  )

describe('PreviewScorersCard', () => {
  it('says the group after the table', () => {
    expect(cardOf(2, 6)).toMatch(/<\/table>.*<p[^>]*>en 6 spelers met één doelpunt<\/p>/s)
  })

  it('says only the sentence when it is the first group', () => {
    const html = cardOf(0, 6)

    expect(html).toContain('>6 spelers met één doelpunt</p>')
    expect(html).not.toContain('<table')
  })
})

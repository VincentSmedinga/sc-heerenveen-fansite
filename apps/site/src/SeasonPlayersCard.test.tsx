import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SeasonPlayersCard } from './SeasonPlayersCard'
import { figuresData, recordPlayer } from './test-record-figures'

describe('SeasonPlayersCard', () => {
  it('says under the table that a match is missing from the minutes', () => {
    const figures = { ...figuresData, players: [recordPlayer(1, 'Jan Aal', { unknownMinutes: [7] })] }
    const html = renderToStaticMarkup(
      <SeasonPlayersCard competition="cup" figures={figures} matches={[]} season="2025/26" whole={figures} />,
    )

    expect(html).toContain('Van 1 wedstrijd kennen we niet alle minuten.')
  })
})

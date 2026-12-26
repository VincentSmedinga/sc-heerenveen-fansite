import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PlayerRatingsCard } from './PlayerRatingsCard'

describe('the card with the grades of the fans', () => {
  it('aligns the average of each last match to the end, under its header', () => {
    const html = renderToStaticMarkup(
      <PlayerRatingsCard
        matchHref={() => undefined}
        name="Jan Proefman"
        ratings={{
          last: [
            {
              average: '7,4',
              competition: 'Eredivisie',
              id: 1,
              match: { goalsAgainst: 1, goalsFor: 2, home: true, opponent: 'Testclub' },
              round: 'Speelronde 1',
              season: '2026/27',
              winner: false,
            },
          ],
          oldSource: false,
          seasonOnly: false,
          seasons: [],
        }}
      />,
    )
    // The second table, of the last matches; the table per season has numbers already.
    const last = html.slice(html.lastIndexOf('<table'))

    expect(last).toContain('<th class="hf-numeric" scope="col"><abbr title="Gemiddeld cijfer">')
    expect(last).toContain('<td class="hf-numeric">7,4</td>')
  })

  it('shows each last match as a ShortMatch with its link, and the round for the same one twice', () => {
    const last = {
      average: '7,4',
      competition: 'Eredivisie' as const,
      match: { extraTime: true, goalsAgainst: 1, goalsFor: 2, home: false, opponent: 'Testclub' },
      season: '2026/27',
      winner: false,
    }
    const html = renderToStaticMarkup(
      <PlayerRatingsCard
        matchHref={() => '/wedstrijden/2026-27/testclub'}
        name="Jan Proefman"
        ratings={{
          last: [
            { ...last, id: 1, round: 'Speelronde 1' },
            { ...last, id: 2, round: 'Speelronde 20' },
          ],
          oldSource: false,
          seasonOnly: false,
          seasons: [],
        }}
      />,
    )

    expect(html).toContain(
      '<th scope="row"><span class="hf-short-match"><a class="hf-short-match-link" href="/wedstrijden/2026-27/testclub">Testclub uit ',
    )
    expect(html).toContain('<abbr title="Na verlenging">n.v.</abbr>')
    // Under the second one for the eye, and inside its link for a screen reader.
    expect(html).toContain('<span class="hf-visually-hidden">, Speelronde 20</span></a>')
    expect(html).not.toContain('Speelronde 1<')
  })
})

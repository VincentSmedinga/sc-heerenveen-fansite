import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PlayerRatingsCard } from './PlayerRatingsCard'

describe('the card with the grades of the fans', () => {
  it('aligns the average of each last match to the end, under its header', () => {
    const html = renderToStaticMarkup(
      <PlayerRatingsCard
        allHref="/spelers/jan-proefman/cijfers"
        inSquadNow
        matchHref={() => undefined}
        name="Jan Proefman"
        ratings={{
          best: [],
          last: [
            {
              average: '7,4',
              competition: 'Eredivisie',
              day: '2026-08-01',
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
          total: 1,
        }}
      />,
    )
    // The second table, of the last matches; the table per season has numbers already.
    const last = html.slice(html.lastIndexOf('<table'))

    expect(last).toContain('<th class="hf-numeric" scope="col"><abbr title="Gemiddeld cijfer">')
    // The average is the key figure of this table (#2859).
    expect(last).toContain('<td class="hf-numeric hf-key">7,4</td>')
  })

  it('says in both tables that the season and the match are only context (#2859)', () => {
    const match = {
      average: '8,9',
      competition: 'Eredivisie' as const,
      day: '2004-04-10',
      id: 1,
      match: { goalsAgainst: 1, goalsFor: 2, home: true, opponent: 'Testclub' },
      round: 'Speelronde 1',
      season: '2003/04',
      winner: false,
    }
    const html = renderToStaticMarkup(
      <PlayerRatingsCard
        allHref="/spelers/jan-proefman/cijfers"
        matchHref={() => undefined}
        name="Jan Proefman"
        ratings={{
          best: [match],
          last: [],
          oldSource: false,
          seasonOnly: false,
          seasons: [{ average: '7,4', count: 40, matches: 9, season: '2003/04' }],
          total: 1,
        }}
      />,
    )

    expect(html.match(/<table[^>]*[ "]hf-data-table-context[ "]/g)).toHaveLength(2)
    expect(html.match(/<th scope="row">/g)).toHaveLength(2)
    // The least number of matches is not a sign: it stands after the legend (#2950).
    const legend = /<p class="hf-meta hf-bar-legend"[^>]*>.*?<\/p>/u.exec(html)?.[0] ?? ''
    expect(legend).toContain('aantal cijfers')
    expect(legend).not.toContain('Een seizoen staat er vanaf')
    expect(html.indexOf('Een seizoen staat er vanaf')).toBeGreaterThan(html.indexOf('aantal cijfers'))
  })

  it('shows each match as a ShortMatch with its link and day, with the day in a second same link', () => {
    const last = {
      average: '7,4',
      competition: 'Eredivisie' as const,
      day: '2026-08-01',
      match: { extraTime: true, goalsAgainst: 1, goalsFor: 2, home: false, opponent: 'Testclub' },
      season: '2026/27',
      winner: false,
    }
    const html = renderToStaticMarkup(
      <PlayerRatingsCard
        allHref="/spelers/jan-proefman/cijfers"
        inSquadNow
        matchHref={() => '/wedstrijden/2026-27/testclub'}
        name="Jan Proefman"
        ratings={{
          best: [],
          last: [
            { ...last, id: 1, round: 'Speelronde 1' },
            { ...last, day: '2027-02-06', id: 2, round: 'Speelronde 20' },
          ],
          oldSource: false,
          seasonOnly: false,
          seasons: [],
          total: 2,
        }}
      />,
    )

    expect(html).toContain(
      '<th scope="row"><span class="hf-short-match"><a class="hf-short-match-link" href="/wedstrijden/2026-27/testclub">Testclub uit ',
    )
    expect(html).toContain('<abbr title="Na verlenging">n.v.</abbr>')
    // The day stands after each match, and inside the second link for a screen reader.
    expect(html).toContain('<time class="hf-meta" dateTime="2026-08-01" style="white-space:nowrap">1 aug 2026</time>')
    expect(html).toContain('<span class="hf-visually-hidden">, 6 feb 2027</span></a>')
    // The link has that day, so the day behind the match is hidden from a screen reader
    // (#2747). The first match has its day only there.
    expect(html).toContain('<time aria-hidden="true" class="hf-meta" dateTime="2027-02-06"')
    expect(html).toContain('<time class="hf-meta" dateTime="2026-08-01"')
    expect(html).not.toContain('Speelronde')
  })

  it('reads the day of a match that is there twice once, also without a page (#2747)', () => {
    const last = {
      average: '7,4',
      competition: 'Eredivisie' as const,
      match: { goalsAgainst: 1, goalsFor: 2, home: false, opponent: 'Testclub' },
      season: '2026/27',
      winner: false,
    }
    const html = renderToStaticMarkup(
      <PlayerRatingsCard
        allHref="/spelers/jan-proefman/cijfers"
        inSquadNow
        matchHref={() => undefined}
        name="Jan Proefman"
        ratings={{
          best: [],
          last: [
            { ...last, day: '2026-08-01', id: 1, round: 'Speelronde 1' },
            { ...last, day: '2027-02-06', id: 2, round: 'Speelronde 20' },
          ],
          oldSource: false,
          seasonOnly: false,
          seasons: [],
          total: 2,
        }}
      />,
    )

    expect(html).toContain('<span class="hf-visually-hidden">, 6 feb 2027</span>')
    expect(html).toContain('<time aria-hidden="true" class="hf-meta" dateTime="2027-02-06"')
    expect(html).toContain('<time class="hf-meta" dateTime="2026-08-01"')
  })

  it('names the list in its caption and puts the tag after the day (#2728)', () => {
    const match = {
      average: '8,9',
      competition: 'Eredivisie' as const,
      day: '2004-04-10',
      id: 1,
      match: { goalsAgainst: 1, goalsFor: 2, home: true, opponent: 'Testclub' },
      round: 'Speelronde 1',
      season: '2003/04',
      winner: true,
    }
    const render = (inSquadNow: boolean) =>
      renderToStaticMarkup(
        <PlayerRatingsCard
          allHref="/spelers/jan-proefman/cijfers"
          inSquadNow={inSquadNow}
          matchHref={() => undefined}
          name="Jan Proefman"
          ratings={{
            best: [{ ...match, match: { ...match.match, opponent: 'Beste FC' } }],
            last: [{ ...match, match: { ...match.match, opponent: 'Laatste FC' } }],
            oldSource: true,
            seasonOnly: false,
            seasons: [],
            total: 1,
          }}
        />,
      )

    expect(render(false)).toContain(
      'Beste wedstrijden waarin Jan Proefman een cijfer van de fans kreeg, het hoogste gemiddelde eerst',
    )
    expect(render(true)).toContain(
      'Laatste wedstrijden waarin Jan Proefman een cijfer van de fans kreeg, de nieuwste eerst',
    )
    // Each list shows its own matches.
    expect(render(false)).toContain('Beste FC')
    expect(render(false)).not.toContain('Laatste FC')
    expect(render(true)).toContain('Laatste FC')
    expect(render(true)).not.toContain('Beste FC')
    expect(render(false)).toMatch(
      /<\/time>.*<span class="hf-meta hf-winner-word">(<svg.*?<\/svg>)? uitblinker<\/span><\/th>/,
    )
  })

  it('ends with a link to every match when there are more than it lists (#2647)', () => {
    const last = {
      average: '7,4',
      competition: 'Eredivisie' as const,
      day: '2026-08-01',
      match: { goalsAgainst: 1, goalsFor: 2, home: true, opponent: 'Testclub' },
      round: 'Speelronde 1',
      season: '2026/27',
      winner: false,
    }
    const render = (total: number) =>
      renderToStaticMarkup(
        <PlayerRatingsCard
          allHref="/spelers/jan-proefman/cijfers"
          inSquadNow
          matchHref={() => undefined}
          name="Jan Proefman"
          ratings={{
            best: [],
            last: [1, 2, 3, 4, 5].map((id) => ({ ...last, id })),
            oldSource: false,
            seasonOnly: false,
            seasons: [],
            total,
          }}
        />,
      )

    expect(render(6)).toContain('href="/spelers/jan-proefman/cijfers"')
    expect(
      render(6)
        .replaceAll(/<svg.*?<\/svg>/g, '')
        .replaceAll(/<\/?span[^>]*>/g, ''),
    ).toContain('Alle 6 wedstrijden met cijfers')
    expect(render(5)).not.toContain('/cijfers"')
  })
})

describe('the table Per seizoen of the grades (#2831)', () => {
  const render = (inSquadNow: boolean) =>
    renderToStaticMarkup(
      <PlayerRatingsCard
        allHref="/spelers/jan-proefman/cijfers"
        inSquadNow={inSquadNow}
        matchHref={() => undefined}
        name="Jan Proefman"
        ratings={{
          best: [],
          last: [],
          oldSource: false,
          seasonOnly: false,
          seasons: [
            { average: '7,0', count: 40, matches: 4, season: '2004/05' },
            { average: '6,0', count: 30, matches: 3, season: '2003/04' },
          ],
          total: 0,
        }}
      />,
    )

  it('has the newest season on top for a player in the squad of now', () => {
    const html = render(true)

    expect(html).toContain('gaven, het nieuwste seizoen eerst')
    expect(html.indexOf('2004/05')).toBeLessThan(html.indexOf('2003/04'))
  })

  it('has the oldest season on top for a player who has left', () => {
    const html = render(false)

    expect(html).toContain('gaven, het oudste seizoen eerst')
    expect(html.indexOf('2003/04')).toBeLessThan(html.indexOf('2004/05'))
  })
})

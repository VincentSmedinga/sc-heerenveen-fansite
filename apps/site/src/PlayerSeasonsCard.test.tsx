import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { PlayerSeason } from './player-seasons'

import { PlayerSeasonsCard, playerSeasonsTable } from './PlayerSeasonsCard'
import { legendsOf } from './test-legend'
import { withoutIcons } from './without-icons'

const season = (name: string, extra: Partial<PlayerSeason> = {}): PlayerSeason => ({
  assists: 1,
  cleanSheets: undefined,
  conceded: undefined,
  goalMoments: [],
  goals: 4,
  goalsByCompetition: {},
  lineupMatches: [],
  matchesInSeason: 34,
  minutes: 2500,
  played: 30,
  playedHow: undefined,
  red: 0,
  reportedMatches: 34,
  season: name,
  shirtNumber: undefined,
  source: 'lineups',
  started: 28,
  yellow: 2,
  ...extra,
  // A season without every finished report has no minutes here, unless a test says otherwise.
  ...(extra.source !== undefined && !('minutes' in extra) ? { minutes: undefined } : {}),
})

const render = (seasons: PlayerSeason[], goalkeeper = false) =>
  withoutIcons(
    renderToStaticMarkup(
      <PlayerSeasonsCard
        address={(value) => `/spelers/${value.replace('/', '-')}`}
        competitions={['Eredivisie']}
        goalkeeper={goalkeeper}
        name="Test Speler"
        seasons={seasons}
      />,
    ),
  )

describe('the cards in the table Per seizoen', () => {
  const cards = (goalkeeper: boolean, seasons: PlayerSeason[]) => playerSeasonsTable(seasons, goalkeeper)

  it('puts geel and rood last, behind the button on a phone: both for a field player, rood for a goalkeeper', () => {
    const field = cards(false, [season('2004/05')])
    const keeper = cards(true, [season('2004/05', { cleanSheets: 3, conceded: 20 })])

    expect(field.columns.map(({ id }) => id)).toEqual([
      'played',
      'minutes',
      'started',
      'goals',
      'assists',
      'yellow',
      'red',
    ])
    // The line-ups and the cards go behind the button on a narrow card, and the minutes too on
    // a narrower one, so a table that is too wide loses a column at a time (#1851).
    expect(field.columns.map(({ more }) => more)).toEqual([
      undefined,
      'narrowest',
      true,
      undefined,
      undefined,
      true,
      true,
    ])
    expect(keeper.columns.map(({ id }) => id)).toEqual([
      'played',
      'minutes',
      'cleanSheets',
      'conceded',
      'yellow',
      'red',
    ])
    expect(keeper.columns.map(({ more }) => more)).toEqual([
      undefined,
      'narrow',
      undefined,
      undefined,
      'narrowest',
      true,
    ])
  })

  it('wraps the table in the button and shows the cards for a field player', () => {
    const html = render([season('2004/05', { red: 1, yellow: 3 })])

    expect(html).toContain('hf-data-table-more')
    expect(html).toContain('hf-more-column')
    expect(legendsOf(html)).toEqual(['gespeeld, minuten, basis, doelpunten, assists, geel, rood'])
  })

  it('ends the legend without a full stop, with the sentences after it as text of their own', () => {
    const html = render([season('2004/05', { cleanSheets: 3, conceded: 20 })], true)

    // The last item ends on its word, and the legend closes before the sentences (no stop).
    expect(html).toMatch(/ rood<\/span><\/span><\/span>[^<.]/u)
    expect(legendsOf(html)).toEqual(['gespeeld, minuten, de nul, tegendoelpunten, geel, rood'])
  })

  it('puts the narrow classes on the header, the cells and the legend of the minutes and of geel', () => {
    const html = render([season('2004/05', { cleanSheets: 3, conceded: 20 })], true)

    expect(html).toContain('<th class="hf-numeric hf-more-narrow" scope="col">')
    expect(html).toContain('<th class="hf-numeric hf-more-narrowest" scope="col">')
    expect(html).toContain('<td class="hf-numeric hf-more-narrow">')
    expect(html).toContain('<td class="hf-numeric hf-more-narrowest">')
    expect(html).toContain('hf-table-legend-item hf-more-narrow')
    expect(html).toContain('hf-table-legend-item hf-more-narrowest')
  })

  it('counts a yellow-red card in both columns: the figures are those of the seasons', () => {
    const [row] = cards(false, [season('2004/05', { red: 1, yellow: 1 })]).rows

    expect(row?.cells.slice(-2)).toEqual([1, 1])
  })

  it('shows a dash, not a nought, for a season without figures, and adds up the others in the total', () => {
    const table = cards(false, [
      season('2004/05', { red: 1, yellow: 3 }),
      season('2003/04', { red: undefined, source: 'wikipedia', started: undefined, yellow: undefined }),
    ])

    expect(table.rows[1]?.cells.slice(-2)).toEqual(['–', '–'])
    expect(table.rows[2]?.cells.slice(-2)).toEqual([3, 1])
    expect(table.complete.yellow).toBe(false)
    expect(table.complete.red).toBe(false)
    expect(render([season('2004/05'), season('2003/04', { red: undefined, yellow: undefined })])).toContain(
      'Het totaal telt alleen de seizoenen met een cijfer.',
    )
  })

  it('has no button Toon meer when no column is left behind it', () => {
    const html = render([season('2004/05', { red: undefined, started: undefined, yellow: undefined })])

    expect(html).not.toContain('hf-data-table-more')
    expect(render([season('2004/05')])).toContain('hf-data-table-more')
  })

  it('has no geel and rood for a player without a figure about cards in any season', () => {
    const table = cards(false, [season('2004/05', { red: undefined, yellow: undefined })])

    expect(table.columns.map(({ id }) => id)).toEqual(['played', 'minutes', 'started', 'goals', 'assists'])
  })
})

describe('the table Per seizoen', () => {
  it('has gespeeld, minuten, basis, doelpunten, assists, geel and rood for a player of the field, the newest season first and a row Totaal', () => {
    const html = render([season('2004/05', { shirtNumber: 35 }), season('2003/04', { goals: 6 })])

    expect(html).toContain('<h2')
    expect(html).toContain('Per seizoen')
    expect(html).toMatch(/<caption class="hf-visually-hidden">De cijfers van Test Speler per seizoen/)
    expect(html).toMatch(/<th scope="col">Seizoen<\/th>/)
    expect(html.match(/<span title="[^"]+">/g)).toEqual([
      '<span title="Gespeeld">',
      '<span title="Minuten">',
      '<span title="Basis">',
      '<span title="Doelpunten">',
      '<span title="Assists">',
      '<span title="Geel">',
      '<span title="Rood">',
    ])
    expect(html.indexOf('2004/05')).toBeLessThan(html.indexOf('2003/04'))
    expect(html).toContain('<a href="/spelers/2004-05"><span class="hf-data-table-whole">2004/05</span></a>')
    expect(html).toContain(
      '<span class="hf-meta hf-data-table-aside"><span aria-hidden="true">nr.\u00a035</span><span class="hf-visually-hidden">rugnummer 35</span></span>',
    )
    expect(html).toContain('<tr class="hf-data-table-total"><th scope="row">Totaal</th>')
    expect(html).toMatch(
      /<th scope="row">Totaal<\/th><td class="hf-numeric">60<\/td><td class="hf-numeric hf-more-narrowest">5\.000<\/td><td class="hf-numeric hf-more-column">56<\/td><td class="hf-numeric">10<\/td><td class="hf-numeric">2<\/td><td class="hf-numeric hf-more-column">4<\/td><td class="hf-numeric hf-more-column">0<\/td>/,
    )
  })

  it('gives both shirt numbers of a season in which he changed, in words for a screen reader', () => {
    const html = render([season('2026/27', { previousShirtNumber: 22, shirtNumber: 1 })])

    expect(html).toContain('<span aria-hidden="true">nr.\u00a022\u00a0→\u00a01</span>')
    expect(html).toContain('<span class="hf-visually-hidden">rugnummer 22, daarna 1</span>')
  })

  it('has a row with a sign between two spells, read as "niet bij sc Heerenveen", and none between seasons that follow', () => {
    const html = render([season('2009/10'), season('2008/09'), season('2004/05'), season('2003/04'), season('2000/01')])
    const gap =
      '<tr class="hf-data-table-gap"><th scope="row"><span aria-hidden="true">⋮</span><span class="hf-visually-hidden">niet bij sc Heerenveen</span></th>'

    expect(html.split(gap)).toHaveLength(3)
    expect(html.indexOf('2008/09')).toBeLessThan(html.indexOf(gap))
    expect(html.indexOf(gap)).toBeLessThan(html.indexOf('2004/05'))
    // The total counts the five seasons only, and is still the last row.
    expect(html).toMatch(/<th scope="row">Totaal<\/th><td class="hf-numeric">150<\/td>/)
    expect(html.lastIndexOf('hf-data-table-gap')).toBeLessThan(html.indexOf('hf-data-table-total'))
    expect(render([season('2004/05'), season('2003/04')])).not.toContain('hf-data-table-gap')
  })

  it('has gespeeld, de nul, tegendoelpunten, geel and rood for a goalkeeper, and not the matches he started or his goals', () => {
    const keeper = { assists: undefined, cleanSheets: 9, conceded: 30, goals: 0, started: 30 }
    const html = render([season('2004/05', keeper)], true)

    expect(html.match(/<span title="[^"]+">/g)).toEqual([
      '<span title="Gespeeld">',
      '<span title="Minuten">',
      '<span title="De nul">',
      '<span title="Tegendoelpunten">',
      '<span title="Geel">',
      '<span title="Rood">',
    ])
    expect(legendsOf(html)).toEqual(['gespeeld, minuten, de nul, tegendoelpunten, geel, rood'])
    expect(html).toContain('van begin tot eind')
  })

  it('leaves out a column without a figure in any season, and shows a dash, not a nought, for a season without one', () => {
    const rows = playerSeasonsTable(
      [
        season('2004/05', { assists: undefined, red: undefined, yellow: undefined }),
        season('2003/04', {
          assists: undefined,
          goals: undefined,
          minutes: undefined,
          played: undefined,
          red: undefined,
          source: 'none',
          started: undefined,
          yellow: undefined,
        }),
      ],
      false,
    )

    expect(rows.columns.map(({ id }) => id)).toEqual(['played', 'minutes', 'started', 'goals'])
    expect(rows.rows[1]?.cells).toEqual(['–', '–', '–', '–'])
  })

  it('says what a dash is, and that the total counts only the seasons with a figure', () => {
    const html = render([
      season('2004/05'),
      season('2003/04', {
        assists: undefined,
        goals: undefined,
        played: undefined,
        source: 'none',
        started: undefined,
        yellow: undefined,
      }),
    ])

    expect(html).toContain('Een streepje: van dat seizoen hebben we geen opstellingen.')
    expect(html).toContain('Het totaal telt alleen de seizoenen met een cijfer.')
  })

  it('has no sentence about a dash or the total when every figure is there', () => {
    const html = render([season('2004/05'), season('2003/04')])

    expect(html).not.toContain('streepje')
    expect(html).not.toContain('totaal telt')
  })

  it('has one short line for each kind of gap, with the seasons as ranges', () => {
    const html = render([
      season('2026/27', { source: 'wikipedia', started: undefined, yellow: undefined }),
      season('2007/08', { matchesInSeason: 41, reportedMatches: 8, source: 'some-lineups' }),
    ])

    expect(html).toContain('Cijfers van Wikipedia: 2026/27.')
    expect(html).toContain('Opstellingen: 2007/08 (8 van 41).')
  })

  it('writes a run of seasons as a range and a lone season as it is', () => {
    const html = render([
      season('2005/06', { source: 'none' }),
      season('2004/05', { source: 'none' }),
      season('2003/04', { source: 'none' }),
      season('2001/02', { source: 'none' }),
      season('2000/01'),
    ])

    expect(html).toContain('Alleen de doelpunten: 2001/02, 2003/04 t/m 2005/06.')
  })

  it('says under the Eredivisie that a season of Wikipedia has no split, with a dash and no zero', () => {
    const html = withoutIcons(
      renderToStaticMarkup(
        <PlayerSeasonsCard
          address={(value) => `/spelers/${value.replace('/', '-')}`}
          competition="league"
          competitions={['Eredivisie']}
          goalkeeper={false}
          name="Test Speler"
          seasons={[
            season('2004/05', { assists: undefined, played: undefined, source: 'wikipedia', started: undefined }),
            season('2003/04'),
          ]}
        />,
      ),
    )

    expect(html).toContain('alleen de Eredivisie, ')
    expect(html).toContain('Geen cijfers per competitie: 2004/05.')
    expect(html).not.toContain('geen opstellingen')
    expect(html).toContain('–')
  })
})

describe('the minutes in the table Per seizoen', () => {
  const note = 'Minuten tellen alleen in een seizoen met een opstelling bij elke wedstrijd.'

  it('shows the minutes of each season and their total, without the line when every season has them', () => {
    const table = playerSeasonsTable([season('2004/05'), season('2003/04', { minutes: 900 })], false)
    const column = table.columns.findIndex(({ id }) => id === 'minutes')

    expect(table.rows.map((row) => row.cells[column])).toEqual([2500, 900, 3400])
    expect(render([season('2004/05')])).not.toContain(note)
  })

  it('shows a dash and the line why for a season without every line-up, and adds up the others', () => {
    const seasons = [season('2004/05'), season('2003/04', { minutes: undefined })]
    const table = playerSeasonsTable(seasons, false)
    const column = table.columns.findIndex(({ id }) => id === 'minutes')

    expect(table.rows.map((row) => row.cells[column])).toEqual([2500, '–', 2500])
    expect(render(seasons)).toContain(note)
    expect(render(seasons)).toContain('Het totaal telt alleen de seizoenen met een cijfer.')
    // The dash of the minutes is not one of a season without line-ups.
    expect(render(seasons)).not.toContain('geen opstellingen')
  })

  it('keeps the column, with a dash as the total, when no season has every line-up', () => {
    const seasons = [season('2004/05', { minutes: undefined })]
    const table = playerSeasonsTable(seasons, false)
    const column = table.columns.findIndex(({ id }) => id === 'minutes')

    expect(table.rows.map((row) => row.cells[column])).toEqual(['–', '–'])
    expect(render(seasons)).toContain(note)
  })

  it('has no column of minutes alone for a player without any other figure', () => {
    const empty = {
      assists: undefined,
      goals: undefined,
      minutes: undefined,
      played: undefined,
      red: undefined,
      started: undefined,
      yellow: undefined,
    }

    expect(render([season('1990/91', empty)])).toBe('')
  })

  it('gives the row of a spell at another club no minutes', () => {
    const table = playerSeasonsTable([season('2004/05'), season('2000/01')], false)

    expect(table.rows[1]).toMatchObject({ cells: [], gap: true })
  })
})

describe('the lines under the table for a season with minutes and reports that are not finished', () => {
  const minutes = { minutes: 900 }
  const withoutFigures = { assists: undefined, played: undefined, started: undefined, yellow: undefined }

  it('says that the minutes count every line-up of a season with only some finished reports', () => {
    const html = render([
      season('2001/02', { ...minutes, matchesInSeason: 42, reportedMatches: 36, source: 'some-lineups' }),
      season('2000/01', { matchesInSeason: 41, reportedMatches: 8, source: 'some-lineups' }),
    ])

    expect(html).toContain('Opstellingen: 2001/02 (36 van 42, de minuten uit alle 42), 2000/01 (8 van 41).')
  })

  it('says where the minutes of a season of Wikipedia come from, and does not deny its line-ups', () => {
    const html = render([
      season('2001/02', { ...minutes, source: 'wikipedia', started: undefined }),
      season('2000/01', { source: 'wikipedia' }),
    ])

    expect(html).toContain('Cijfers van Wikipedia: 2000/01.')
    expect(html).toContain('Cijfers van Wikipedia, de minuten uit onze opstellingen: 2001/02.')
    expect(html).toContain('Een streepje: dat cijfer hebben we niet van dat seizoen.')
    expect(html).not.toContain('geen opstellingen')
  })

  it('says that a season without a finished report has the goals and the minutes', () => {
    const html = render([season('1995/96', { ...withoutFigures, ...minutes, source: 'none' }), season('1994/95')])

    expect(html).toContain('Alleen de doelpunten en de minuten: 1995/96.')
    expect(html).not.toContain('Alleen de doelpunten:')
    expect(html).not.toContain('geen opstellingen')
  })

  it('says under the Eredivisie that a season of Wikipedia has the goals and the minutes', () => {
    const html = renderToStaticMarkup(
      <PlayerSeasonsCard
        address={(value) => value}
        competition="league"
        competitions={['Eredivisie']}
        goalkeeper={false}
        name="Test Speler"
        seasons={[season('2001/02', { ...withoutFigures, ...minutes, source: 'wikipedia' }), season('2000/01')]}
      />,
    )

    expect(html).toContain('Per competitie alleen de doelpunten en de minuten: 2001/02.')
    expect(html).not.toContain('Geen cijfers per competitie')
  })

  it('says only the minutes for a season without a finished report and without a goal', () => {
    const html = render([
      season('1995/96', { ...withoutFigures, ...minutes, goals: undefined, source: 'none' }),
      season('1994/95'),
    ])

    expect(html).toContain('Alleen de minuten: 1995/96.')
    expect(html).not.toContain('Alleen de doelpunten')
  })

  it('does not say that the minutes count every line-up when one competition is chosen', () => {
    const html = renderToStaticMarkup(
      <PlayerSeasonsCard
        address={(value) => value}
        competition="league"
        competitions={['Eredivisie']}
        goalkeeper={false}
        name="Test Speler"
        seasons={[season('2001/02', { ...minutes, matchesInSeason: 42, reportedMatches: 36, source: 'some-lineups' })]}
      />,
    )

    expect(html).toContain('Opstellingen: 2001/02 (36 van 42).')
    expect(html).not.toContain('de minuten uit alle')
  })
})

describe('the strip at the foot of the card (#2525)', () => {
  const withLinks = (...links: { href: string; label: string }[]) =>
    renderToStaticMarkup(
      <PlayerSeasonsCard
        address={(value) => `/spelers/${value}`}
        competitions={['Eredivisie']}
        goalkeeper={false}
        links={links}
        name="Jan de Vries"
        seasons={[season('2003/04')]}
      />,
    )

  it('links to each list page he has, and has no strip without one', () => {
    const html = withLinks(
      { href: '/spelers/jan-de-vries/doelpunten', label: 'Alle doelpunten' },
      { href: '/spelers/jan-de-vries/kaarten', label: 'Alle kaarten' },
    )
    // The arrow of the link stands inside its last word, so read the text without the tags.
    const text = html.replace(/<[^>]+>/g, '')

    expect(html).toContain('href="/spelers/jan-de-vries/doelpunten"')
    expect(html).toContain('href="/spelers/jan-de-vries/kaarten"')
    expect(text).toContain('Alle doelpunten')
    expect(text).toContain('Alle kaarten')
    expect(withLinks()).not.toContain('hf-card-strip')
  })
})

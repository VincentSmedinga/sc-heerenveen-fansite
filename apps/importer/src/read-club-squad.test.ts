import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { readClubSquad, readClubSquadRows } from './read-club-squad.ts'

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')

const season = '2026/27'

/** The players of an excerpt as number, name and position, which is too short to be a squad. */
function rowsOf(text: string) {
  const read = readClubSquadRows(text, season)

  return read.kind === 'error' ? read.message : read.players.map((p) => [p.shirtNumber, p.name, p.position])
}

/** A table in the shape of our own: this many players of each line, with invented names. */
function squadText(counts: [heading: string, count: number][], extraRows: string[] = []) {
  const rows = counts.flatMap(([heading, count]) => [
    `! colspan=3 | ${heading}`,
    ...Array.from({ length: count }, (_, i) => `| ${i + 1} || {{NL-VLAG}} || Speler ${heading} ${i + 1}`),
  ])

  return ['== Selectie ==', '{|', ...[...rows, ...extraRows].flatMap((row) => ['|-', row]), '|}'].join('\n')
}

const wholeSquad: [string, number][] = [
  ['Keepers', 2],
  ['Verdedigers', 6],
  ['Middenvelders', 6],
  ['Aanvallers', 4],
]

describe('reading the squad of another club', () => {
  it('reads the table under Selectie with the columns found by their headings', () => {
    const read = readClubSquad(fixture('wikipedia-club-squad.wiki'), season)

    expect(read).toMatchObject({ kind: 'read', warnings: [] })
    expect(read.kind === 'read' && read.players).toHaveLength(19)
    expect(read.kind === 'read' && read.players.slice(0, 4)).toEqual([
      { name: 'Karel Doelman', position: 'doelman', shirtNumber: 1, wikipediaPage: 'Karel Doelman' },
      {
        name: 'Jonas Stopper',
        position: 'verdediger',
        shirtNumber: 4,
        wikipediaPage: 'Jonas Stopper (voetballer, 1998)',
      },
      { name: 'Max Zonderartikel', position: 'middenvelder', shirtNumber: 8, wikipediaPage: null },
      { name: 'Aron Aanvaller', position: 'aanvaller', shirtNumber: null, wikipediaPage: 'Aron Aanvaller' },
    ])
  })

  it('reads a table in the shape of our own, with group headings and no column headings', () => {
    const read = readClubSquadRows(
      [
        '=== Selectie ===',
        '{| class="wikitable"',
        '! colspan=3 | Keepers',
        '|-',
        '| 1 || {{Vlag|Nederland}} || [[Karel Doelman]]',
        '|-',
        '! colspan=3 | Verdedigers',
        '|-',
        '| 4 || {{Vlag|België}} || [[Jonas Stopper]]',
        '|}',
      ].join('\n'),
      season,
    )

    expect(read).toMatchObject({
      kind: 'read',
      players: [
        { name: 'Karel Doelman', position: 'doelman', shirtNumber: 1 },
        { name: 'Jonas Stopper', position: 'verdediger', shirtNumber: 4 },
      ],
    })
  })

  it('gives an error for an article without the section, and for a section without a table', () => {
    expect(readClubSquad(fixture('wikipedia-club-without-squad.wiki'), season)).toEqual({
      kind: 'error',
      message: 'the article has no section Selectie',
    })
    expect(readClubSquad('== Selectie ==\nAlleen tekst.\n\n== Stadion ==\n{|\n| 1 || x || [[Y]]\n|}', season)).toEqual({
      kind: 'error',
      message: 'the section Selectie has no table',
    })
  })

  it('warns about a row it cannot read, and errors when no row can be read', () => {
    const read = readClubSquadRows(
      '== Selectie ==\n{|\n! Nr.\n! Naam\n|-\n| 1 || [[Karel Doelman]]\n|-\n| 2 || {{x}}\n|}',
      season,
    )

    expect(read).toMatchObject({ kind: 'read', warnings: ['1 row of the table under Selectie could not be read'] })
    expect(readClubSquadRows('== Selectie ==\n{|\n! Nr.\n! Naam\n|-\n| 2 || {{x}}\n|}', season)).toMatchObject({
      kind: 'error',
    })
  })
})

describe('the shapes of the tables in the articles of 16 December 2026', () => {
  it('leaves a flag in the cell of the name out of the name', () => {
    expect(rowsOf(fixture('wikipedia-club-squad-flag-in-name.wiki'))).toEqual([
      [1, 'Rome-Jayden Owusu-Oduro', 'doelman'],
      [2, 'Seiya Maikuma', 'verdediger'],
      [3, 'Wouter Goes', 'verdediger'],
    ])
  })

  it('takes a heading in a plain cell across the table, leaves the mark of the captain and the staff out', () => {
    expect(rowsOf(fixture('wikipedia-club-squad-captain-and-staff.wiki'))).toEqual([
      [1, 'Ronald Koeman jr.', 'doelman'],
      [2, 'Jeff Hardeveld', 'verdediger'],
    ])
  })

  it('takes a cell across the table that is no heading for a note, without a warning', () => {
    const read = readClubSquadRows(fixture('wikipedia-club-squad-note.wiki'), season)

    expect(read).toMatchObject({ kind: 'read', warnings: [] })
    expect(read.kind === 'read' && read.players.map((player) => player.name)).toEqual([
      'Dylan Mbayo',
      'Odysseus Velanas',
    ])
  })

  it('finds the squad under Eerste selectie', () => {
    expect(rowsOf(fixture('wikipedia-club-squad-first-selection.wiki'))).toEqual([
      [1, 'Lars Unnerstall', 'doelman'],
      [16, 'Joël Drommel', 'doelman'],
      [3, 'Robin Pröpper', 'verdediger'],
    ])
  })

  it('finds the squad under Eerste elftal when the article has no other heading for it', () => {
    const text = fixture('wikipedia-club-squad-first-team.wiki')

    expect(rowsOf(text)).toEqual([
      [1, 'Marc-André ter Stegen', 'doelman'],
      [22, 'Joeri Heerkens', 'doelman'],
      [2, 'Lucas Rosa', 'verdediger'],
    ])
    // Another heading for the squad wins.
    expect(rowsOf(`${text}\n== Selectie ==\n{|\n! Nr.\n! Naam\n|-\n| 9 || Piet Anders\n|}`)).toEqual([
      [9, 'Piet Anders', null],
    ])
  })

  it('refuses a squad under Eerste elftal of an earlier season', () => {
    expect(readClubSquad(fixture('wikipedia-club-squad-first-team.wiki'), '2027/28')).toEqual({
      kind: 'error',
      message: 'the section Eerste elftal has the squad of 2026/27, not 2027/28',
    })
  })

  it('refuses an article with only the squad of an earlier season', () => {
    const text = fixture('wikipedia-club-squad-earlier-season.wiki')
    const refused = { kind: 'error', message: 'the article has no section Selectie' }

    expect(readClubSquad(text, season)).toEqual(refused)
    expect(readClubSquad(`== Eerste elftal ==\n{|\n|}\n${text}`, season)).toEqual(refused)
  })

  it.each(['Selectie 2026/27', 'Huidige selectie 2026/27', 'Spelerskern 2026–27', 'Eerste selectie 2026-2027'])(
    'reads the squad under "%s", which names this season',
    (title) => {
      expect(rowsOf(`== ${title} ==\n{|\n! Nr.\n! Naam\n|-\n| 9 || Piet Anders\n|}`)).toEqual([
        [9, 'Piet Anders', null],
      ])
    },
  )

  it.each(['Selectie 2025/26', 'Spelerskern 2027/28', 'Selectie 2026'])(
    'does not take "%s" for the squad of this season',
    (title) => {
      expect(rowsOf(`== ${title} ==\n{|\n! Nr.\n! Naam\n|-\n| 9 || Piet Anders\n|}`)).toBe(
        'the article has no section Selectie',
      )
    },
  )

  it('keeps the columns of the first row of headings, and leaves the loaned players in a second table out', () => {
    expect(rowsOf(fixture('wikipedia-club-squad-second-header.wiki'))).toEqual([
      [1, 'Tjark Ernst', 'doelman'],
      [33, 'Florian Kastenmeier', 'doelman'],
      [2, 'Bart Nieuwkoop', 'verdediger'],
    ])
  })

  it('leaves the loaned players under a heading of their own out', () => {
    expect(rowsOf(fixture('wikipedia-club-squad-loaned.wiki'))).toEqual([
      [1, 'Nick Olij', 'doelman'],
      [32, 'Matěj Kovář', 'doelman'],
    ])
  })

  const loanedOrStaff = [
    'Staf',
    'Staf 2025/26',
    'Technische en medische staf',
    'Trainersstaf',
    'Verhuurd',
    'Verhuurd aan andere clubs',
    'Verhuurde spelers 2026/27',
    'Uitgeleende spelers',
  ]
  const theSquad = ['Selectie en staf', 'Spelers en staf', 'Aanvallers']

  /** A squad with a goalkeeper, then this heading with one player under it, then a striker. */
  const withSection = (title: string) =>
    [
      squadText([['Keepers', 1]]),
      `=== ${title} ===`,
      '{|\n! Nr.\n! Naam\n|-\n| 30 || Onder Het Kopje\n|}',
      '=== Aanvallers ===\n{|\n! Nr.\n! Naam\n|-\n| 9 || Na Het Kopje\n|}',
    ].join('\n')

  const namesOf = (text: string) => {
    const read = readClubSquadRows(text, season)

    return read.kind === 'read' ? read.players.map((player) => player.name) : read.message
  }

  it.each(loanedOrStaff)('leaves the section "%s" out and reads on after it', (title) => {
    expect(namesOf(withSection(title))).toEqual(['Speler Keepers 1', 'Na Het Kopje'])
  })

  it.each(theSquad)('keeps the section "%s"', (title) => {
    expect(namesOf(withSection(title))).toEqual(['Speler Keepers 1', 'Onder Het Kopje', 'Na Het Kopje'])
  })

  it.each(loanedOrStaff)('leaves the rest of a table out after a row "%s"', (title) => {
    const text = squadText([['Keepers', 1]], [`! colspan=3 | ${title}`, '| 30 || {{NL-VLAG}} || Onder Het Kopje'])

    expect(namesOf(text)).toEqual(['Speler Keepers 1'])
  })

  it('leaves a table out whose caption says it holds loaned players', () => {
    const text = [
      squadText([['Keepers', 1]]),
      "{|\n|+ style=\"text-align:left\" | '''Verhuurde spelers'''\n! Nr.\n! Naam\n|-\n| 30 || Verhuurde Speler\n|}",
    ].join('\n')

    expect(namesOf(text)).toEqual(['Speler Keepers 1'])
  })

  it('does not take the caption of the squad for a row', () => {
    const read = readClubSquadRows(
      '== Selectie ==\n{|\n|+ Eerste elftal\n|-\n! Nr.\n! Land\n! Naam\n|-\n| 1 || x || Piet Anders\n|}',
      season,
    )

    expect(read).toMatchObject({ kind: 'read', warnings: [] })
  })

  it('leaves the players under a row in the table that says they are loaned or staff out', () => {
    const text = squadText(
      [['Keepers', 1]],
      ["| colspan=3 | '''Verhuurde spelers'''", '| 30 || {{NL-VLAG}} || Verhuurde Speler'],
    )

    expect(rowsOf(text)).toEqual([[1, 'Speler Keepers 1', 'doelman']])
  })
})

describe('what is not a squad', () => {
  it('reads a whole squad', () => {
    const read = readClubSquad(squadText(wholeSquad), season)

    expect(read.kind === 'read' && read.players).toHaveLength(18)
  })

  it.each([
    [
      'too few players',
      [
        ['Keepers', 2],
        ['Verdedigers', 5],
        ['Middenvelders', 6],
        ['Aanvallers', 4],
      ],
      '17 players',
    ],
    [
      'one goalkeeper',
      [
        ['Keepers', 1],
        ['Verdedigers', 7],
        ['Middenvelders', 6],
        ['Aanvallers', 4],
      ],
      '1 goalkeeper',
    ],
    [
      'an empty line',
      [
        ['Keepers', 2],
        ['Verdedigers', 10],
        ['Middenvelders', 6],
      ],
      'no aanvaller',
    ],
    [
      'too many players',
      [
        ['Keepers', 2],
        ['Verdedigers', 20],
        ['Middenvelders', 20],
        ['Aanvallers', 4],
      ],
      '46 players',
    ],
  ] satisfies [string, [string, number][], string][])('refuses a squad with %s', (_, counts, reason) => {
    expect(readClubSquad(squadText(counts), season)).toEqual({
      kind: 'error',
      message: expect.stringMatching(new RegExp(`^the table under Selectie is not a squad: .*${reason}`, 'u')),
    })
  })

  it('refuses a squad with a player twice', () => {
    const read = readClubSquad(squadText(wholeSquad, ['| 30 || {{NL-VLAG}} || Speler Aanvallers 1']), season)

    expect(read).toMatchObject({ kind: 'error', message: expect.stringContaining('in the squad twice') })
  })

  it('refuses a squad with a name without letters', () => {
    const read = readClubSquad(squadText(wholeSquad, ['| 30 || {{NL-VLAG}} || 13']), season)

    expect(read).toEqual({ kind: 'error', message: "the table under Selectie has a name without letters: '13'" })
  })

  it('reads a long line of templates in one pass', () => {
    const name = `${'{{a|'.repeat(20_000)}${'}}'.repeat(20_000)} Lange Naam`

    expect(rowsOf(`== Selectie ==\n{|\n! Nr.\n! Naam\n|-\n| 1 || ${name}\n|}`)).toEqual([[1, 'Lange Naam', null]])
  })
})

import { describe, expect, it } from 'vitest'

import { matchIconNames } from './match-icon/MatchIcon'
import { tableColumns, tableLegend } from './table-columns'

const all = Object.entries(tableColumns)

describe('tableColumns', () => {
  it('holds the set of the columns with their icons and their words', () => {
    expect(Object.fromEntries(all.map(([key, { icon, name }]) => [key, `${icon} ${name}`]))).toEqual({
      assists: 'assists assists',
      average: 'average gemiddelde score',
      away: 'away uit',
      cleanSheets: 'cleanSheets de nul',
      conceded: 'conceded tegendoelpunten',
      drawn: 'drawn gelijk',
      goalDifference: 'goalDifference doelsaldo',
      goalInvolvement: 'goalInvolvement doelpunten en assists',
      goals: 'goal doelpunten',
      goalsFor: 'goalsFor doelpunten',
      goalsPerMatch: 'goalsPerMatch doelpunten per wedstrijd',
      hattricks: 'hattricks hattricks',
      home: 'home thuis',
      lost: 'lost verlies',
      minutes: 'minutes minuten',
      minutesPerGoal: 'minutesPerGoal minuten per doelpunt',
      penalties: 'penalties strafschoppen',
      played: 'played gespeeld',
      playingTimeShare: 'playingTimeShare aandeel speeltijd',
      points: 'points punten',
      pointsPerMatch: 'pointsPerMatch punten per wedstrijd',
      red: 'redCard rood',
      seasons: 'seasons seizoenen',
      started: 'started basis',
      substituted: 'in ingevallen',
      substitutedOff: 'out gewisseld',
      substituteGoals: 'substituteGoals doelpunten als invaller',
      wholeMatches: 'wholeMatches volle wedstrijden',
      won: 'won winst',
      yellow: 'yellowCard geel',
    })
  })

  it('gives every column an icon of its own and a word of its own, except the goals for', () => {
    expect(new Set(all.map(([, { icon }]) => icon)).size).toBe(all.length)
    // `goalsFor` says `doelpunten` like `goals`: it is only used beside `conceded`, never in a
    // table with `goals`.
    const others = all.filter(([key]) => key !== 'goalsFor')

    expect(new Set(others.map(([, { name }]) => name)).size).toBe(others.length)
    expect(tableColumns.goalsFor.name).toBe(tableColumns.goals.name)
  })

  it('has an icon for every column, and a column for every icon that is not only an event', () => {
    const eventsOnly = ['ownGoal', 'penaltyMissed', 'substitution', 'yellowRedCard']
    const names = matchIconNames.filter((name) => !eventsOnly.includes(name))

    expect(all.map(([, { icon }]) => icon).toSorted()).toEqual(names.toSorted())
  })

  it('has no letter left', () => {
    for (const [, column] of all) expect(column).not.toHaveProperty('abbreviation')
  })

  it('refuses a legend with both the goals and the goals for, which say the same word', () => {
    expect(() => tableLegend([tableColumns.goals, tableColumns.goalsFor])).toThrow(/cannot share a table/u)
    expect(() => tableLegend([tableColumns.goalsFor, tableColumns.conceded])).not.toThrow()
  })
})

import type { PlayerRecordStats } from '@fansite/db/match-records'

import type { RecordFigures } from './record-figures'

// Made-up figures from the match records, for the tests of the page Spelers (#832).

const none = {
  assistMatches: [],
  assists: 0,
  cleanSheets: 0,
  goals: 0,
  goalsInUnknownMinutes: 0,
  goalsWithoutAssist: 0,
  matches: 0,
  minutes: 0,
  penalties: 0,
  personFamilyName: null,
  personFamilyNamePrefix: null,
  personGivenName: null,
  personLine: null,
  personSlug: null,
  redCards: 0,
  starts: 0,
  substitutedOff: 0,
  substituteGoals: 0,
  substituteMatches: [],
  substitutions: 0,
  unknownMinutes: [],
  wholeMatches: 0,
  yellowCards: 0,
}

/** A player of the records, with the figures in `values`. */
export const recordPlayer = (
  playerId: number,
  name: string,
  values: Partial<PlayerRecordStats> = {},
): PlayerRecordStats => ({ ...none, name, playerId, ...values })

/**
 * Five players of ours: Oyen with the most minutes, Vos and Mees with the same minutes and the
 * same whole matches, Vos with the same assists as Bank, Reserve who was on the bench and never
 * came on, and Bank who came on and scored twice. Mees and Reserve are the goalkeepers (#1894).
 */
export const recordPlayers: PlayerRecordStats[] = [
  recordPlayer(1, 'Luca Oyen', {
    assists: 2,
    goals: 5,
    matches: 12,
    minutes: 930,
    personFamilyName: 'Oyen',
    personGivenName: 'Luca',
    starts: 10,
    substitutedOff: 4,
    substitutions: 2,
    wholeMatches: 6,
    yellowCards: 3,
  }),
  recordPlayer(2, 'Sander Vos', {
    assists: 4,
    goals: 1,
    matches: 10,
    minutes: 900,
    personFamilyName: 'Vos',
    personGivenName: 'Sander',
    redCards: 2,
    starts: 10,
    wholeMatches: 9,
    yellowCards: 2,
  }),
  recordPlayer(3, 'Jan Bank', {
    assists: 4,
    goals: 2,
    matches: 6,
    minutes: 120,
    personFamilyName: 'Bank',
    personGivenName: 'Jan',
    substituteGoals: 2,
    substitutions: 6,
  }),
  recordPlayer(4, 'Kees Reserve', { personFamilyName: 'Reserve', personGivenName: 'Kees', personLine: 'doelman' }),
  recordPlayer(5, 'Pim Mees', {
    cleanSheets: 4,
    matches: 10,
    minutes: 900,
    personFamilyName: 'Mees',
    personGivenName: 'Pim',
    personLine: 'doelman',
    starts: 10,
    substitutedOff: 1,
    wholeMatches: 9,
  }),
]

/** Twelve of the fourteen played matches have a record that is klaar. */
export const figuresData: RecordFigures = {
  goalsFor: 21,
  known: 12,
  maxMinutes: 1080,
  played: 14,
  players: recordPlayers,
  seasonHasRecords: true,
}

/** A season without a record that is klaar. */
export const noRecords: RecordFigures = {
  goalsFor: 0,
  known: 0,
  maxMinutes: 0,
  played: 14,
  players: [],
  seasonHasRecords: false,
}

/** A season with cards from the page of the season only (#2730): one player, two cards. */
export const onlyCardFigures: RecordFigures = {
  ...noRecords,
  players: [
    recordPlayer(9, 'Jan Kaart', {
      personFamilyName: 'Kaart',
      personGivenName: 'Jan',
      redCards: 0,
      yellowCards: 2,
    }),
  ],
  unrecorded: { carded: new Set([9]), unattributed: { red: 1, yellow: 0 } },
}

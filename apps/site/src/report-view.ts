import type { ReportedMatch, ReportedPersonName, ReportedPlayerName, ReportPhase } from '@fansite/db/match-reports'
import type { MatchHeaderFact, MatchPlayerName } from '@fansite/design-system'

import { reportBenchUnknown, reportFormationDerived, reportPlacesUnknown } from '@fansite/db/schema'
import { capitaliseName } from '@fansite/shared/player-name'

import type { MatchPageData } from './match-page'

import { playerHref } from './player-address'
import { leadOfNamesake, type NameParts, personNameParts } from './player-name'

// What the page of a match shows, taken from a report that has passed the rules: the plain data
// of `match-page.ts`, with the names of the players in the two parts `PlayerName` shows.

export { ourClub } from './match-page'

/**
 * The data of the page of a match from a stored report that has passed the rules. The players
 * are in the order the form had them: the report keeps them in the order of their rows. A match
 * that is still being played (`phase`) has no result: its stand is the number of goals of each
 * team in the report.
 */
export function matchPageDataOf(
  reported: ReportedMatch,
  facts: MatchHeaderFact[],
  complete: boolean,
  phase?: ReportPhase,
): MatchPageData {
  const { match, names, stored } = reported
  const players = new Map(stored.appearances.map((player) => [player.id, player]))
  const standFor = stored.goals.filter((goal) => goal.ours).length
  const standAgainst = stored.goals.length - standFor

  return {
    afterNinety:
      match.afterNinetyFor !== null && match.afterNinetyAgainst !== null
        ? { against: match.afterNinetyAgainst, for: match.afterNinetyFor }
        : null,
    benchUnknown: reportBenchUnknown(stored.report),
    cards: stored.cards.map((card) => ({
      kind: card.kind,
      minute: card.minute,
      playerId: card.appearanceId,
      stoppageMinutes: card.stoppageMinutes,
    })),
    complete,
    extraTime: match.extraTime,
    facts,
    formationOursDerived: reportFormationDerived(stored.report),
    formations: { opponent: stored.report.formationOpponent, ours: stored.report.formationOurs },
    // A goal without a player is a goal of an opponent whose line-up the report doesn't have,
    // with only the name of its scorer (#1934).
    goals: stored.goals.flatMap((goal) =>
      (goal.appearanceId === null && goal.name.trim() === '') ||
      (goal.appearanceId !== null && !players.has(goal.appearanceId))
        ? []
        : [
            {
              assistId: goal.assistAppearanceId,
              minute: goal.minute,
              ours: goal.ours,
              ownGoal: goal.ownGoal,
              penalty: goal.penalty,
              playerId: goal.appearanceId,
              ...(goal.appearanceId === null
                ? { scorerName: withPage(nameOfPlayer(goal.name, undefined), reported.scorerSlugs.get(goal.id)) }
                : {}),
              stoppageMinutes: goal.stoppageMinutes,
            },
          ],
    ),
    goalsAgainst: phase === undefined ? (match.goalsAgainst ?? 0) : standAgainst,
    goalsFor: phase === undefined ? (match.goalsFor ?? 0) : standFor,
    home: match.home,
    incidents: stored.incidents.map((incident) => ({
      kind: incident.kind,
      minute: incident.minute,
      playerId: incident.appearanceId,
      stoppageMinutes: incident.stoppageMinutes,
    })),
    kicks: stored.shootout.map((kick) => ({
      ours: kick.ours,
      playerId: kick.appearanceId,
      result: kick.outcome,
      round: kick.round,
    })),
    opponent: match.opponent,
    opponentColour: reported.opponentColour,
    opponentComplete: stored.report.opponentComplete,
    penalties:
      match.penaltiesFor !== null && match.penaltiesAgainst !== null
        ? { against: match.penaltiesAgainst, for: match.penaltiesFor }
        : null,
    placesUnknown: reportPlacesUnknown(stored.report),
    ...(phase === undefined ? {} : { phase }),
    players: stored.appearances.map((player) => {
      const opponent = reported.opponentPersons.get(player.id)

      return {
        captain: player.captain,
        id: player.id,
        lead: leadOfNamesake(names.get(player.id)),
        name: withPage(nameOfPlayer(player.name, names.get(player.id)), opponent?.slug),
        ours: player.ours,
        person: personOf(opponent),
        shirtNumber: player.shirtNumber,
        starter: player.starter,
      }
    }),
    substitutions: stored.substitutions.map((substitution) => ({
      inId: substitution.appearanceInId,
      minute: substitution.minute,
      outId: substitution.appearanceOutId,
      stoppageMinutes: substitution.stoppageMinutes,
    })),
  }
}

/** The name of the person of an opponent, as `PersonName` has it. */
const personOf = (known: ReportedPersonName | undefined) =>
  known === undefined
    ? undefined
    : {
        personFamilyName: known.familyName,
        personFamilyNamePrefix: known.familyNamePrefix,
        personGivenName: known.givenName,
      }

/**
 * The name of a player of the report in the two parts `PlayerName` shows. A player of ours
 * takes the name the importer kept of his person, and otherwise the search term of his row in
 * `players` as the surname when the name ends with it. A player of the opponent, or one we know
 * no parts of, is one name in the normal weight: nothing is guessed.
 */
export function nameOfPlayer(name: string, known: ReportedPlayerName | undefined): MatchPlayerName {
  const href = playerHref(known?.slug)

  return { ...partsOfPlayer(name, known), ...(href === undefined ? {} : { href }) }
}

function partsOfPlayer(name: string, known: ReportedPlayerName | undefined): MatchPlayerName {
  const whole = { givenName: capitaliseName(name), surname: '' }

  if (known === undefined) {
    return whole
  }

  const kept: NameParts | undefined = personNameParts({
    personFamilyName: known.familyName,
    personFamilyNamePrefix: known.familyNamePrefix,
    personGivenName: known.givenName,
  })

  if (kept !== undefined) {
    return kept
  }

  const term = known.searchTerm

  if (term !== null && term !== '' && name.endsWith(term)) {
    const given = name.slice(0, name.length - term.length).trim()

    return given === '' ? { surname: capitaliseName(term) } : { givenName: given, surname: term }
  }

  return whole
}

/**
 * The name with the link to the page of a player, for an opponent who has one with us: someone
 * who played or stood in the squad for us. Ours have their link from `nameOfPlayer`.
 */
function withPage(name: MatchPlayerName, slug: null | string | undefined): MatchPlayerName {
  const href = playerHref(slug)

  return href === undefined ? name : { ...name, href }
}

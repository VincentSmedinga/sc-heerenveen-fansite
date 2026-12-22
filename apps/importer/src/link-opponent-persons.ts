// Gives the players of the opponent in the match reports their person (#1544), in the style
// of `link-players.ts`: the rules are `linkOpponentPersons` in `@fansite/db/opponent-persons`,
// and this file is the step of the hourly import and the lines for its log. The step runs
// after the steps that make persons, and a second run finds nothing left to link.
import type { Database } from '@fansite/db/client'
import type {
  FuzzyNameLink,
  MiddleNameLink,
  OpponentGoalCounts,
  OpponentPersonResult,
} from '@fansite/db/opponent-persons'

import { linkOpponentGoals, linkOpponentPersons } from '@fansite/db/opponent-persons'

/**
 * A line for the log per link through the same name at the same club, the start of a longer
 * name or one letter of difference (#2355): the name in the line-up, the club and the person,
 * so a wrong link can be found.
 */
export function describeFuzzyNameLinks(links: readonly FuzzyNameLink[]): string[] {
  const how = {
    club: 'the same name at the club',
    letter: 'a name with one letter of difference',
    start: 'the start of a longer name',
  }

  return links.map(
    ({ club, name, person, rule }) =>
      `Opponents' players: '${name}' of ${club} got the person '${person}' through ${how[rule]}.`,
  )
}

/**
 * A line for the log per link through a name without a middle name (#2204): the name in the
 * line-up, the name of the person and the club, so a wrong link can be found.
 */
export function describeMiddleNameLinks(links: readonly MiddleNameLink[]): string[] {
  return links.map(
    ({ club, name, person }) =>
      `Opponents' players: '${name}' of ${club} got the person '${person}' through a name without a middle name.`,
  )
}

/**
 * The line for the log about the goals of the opponent that got their person through the page
 * of the scorer (#918). It says nothing when no goal was linked and none waits for a person.
 */
export function describeOpponentGoals({ linked, missedLinked, missedUnknown, unknown }: OpponentGoalCounts): string[] {
  return [
    ...(linked + unknown === 0
      ? []
      : [
          `Opponents' goals: ${linked} got a person through the page of the scorer, ${unknown} left without (nobody has the page).`,
        ]),
    ...(missedLinked + missedUnknown === 0
      ? []
      : [
          `Missed penalties: ${missedLinked} got a person through the page of the player, ${missedUnknown} left without (nobody has the page).`,
        ]),
  ]
}

/**
 * The lines for the log: how many rows got a person through a goal, through the name, through a
 * name without a middle name and through the squad of the club, and how many stayed empty
 * because the name fits nobody or more than one person or the age cannot be, and then the
 * links of a middle name. It says nothing when there was no row without a person to look
 * at.
 */
export function describeOpponentPersons(counts: OpponentPersonResult): string[] {
  const { age, club, excepted, fuzzyLinks, goal, letter, middle, middleLinks, name, nobody, several, squad, start } =
    counts

  if (goal + middle + name + nobody + several + excepted + age + squad + club + start + letter === 0) {
    return []
  }

  return [
    `Opponents' players: ${goal} got a person through a goal, ${name} through the name, ` +
      `${club === 0 ? '' : `${club} through the same name at the club, `}` +
      `${middle === 0 ? '' : `${middle} through a name without a middle name, `}` +
      `${start === 0 ? '' : `${start} through the start of a longer name, `}` +
      `${letter === 0 ? '' : `${letter} through a name with one letter of difference, `}` +
      `${squad === 0 ? '' : `${squad} through the squad of the club, `}` +
      `${nobody} left without (the name fits nobody), ${several} left without (the name fits more than one person)` +
      `${excepted === 0 ? '' : `, ${excepted} left without (on the list of namesakes)`}` +
      `${age === 0 ? '' : `, ${age} left without (their age cannot be)`}.`,
    ...describeMiddleNameLinks(middleLinks),
    ...describeFuzzyNameLinks(fuzzyLinks),
  ]
}

/**
 * Runs the step on an open database, for the regular import, which holds the lock. A failure
 * is a warning and no failed import.
 */
export async function importOpponentPersons(db: Database): Promise<string[]> {
  try {
    // The goals first: a goal that points to a row of the opponent gives that row its person.
    return [
      ...describeOpponentGoals(await linkOpponentGoals(db)),
      ...describeOpponentPersons(await linkOpponentPersons(db)),
    ]
  } catch (error) {
    return [`Opponents' players: warning, no persons linked: ${error instanceof Error ? error.message : String(error)}`]
  }
}

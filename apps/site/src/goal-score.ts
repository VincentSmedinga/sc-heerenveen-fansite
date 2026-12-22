import { homeFirst } from '@fansite/design-system/score'
/*
 * The score after each goal of a match, for the page of a match and for the matches under a
 * top scorer: the order of the goals, when the score is certain, and what it is then. There is
 * one rule for both. The match winners use the same order and the same certainty.
 */

/** A moment on the clock: a minute with its added time, or no minute at all. */
type Moment = { minute: null | number; stoppageMinutes?: null | number | undefined }

/** A goal as far as the score goes: `ours` says which side gets it, also for an own goal. */
type ScoredGoal = Moment & { ours: boolean }

/** A minute on the clock as a number that sorts 45+2 before 46. */
const clock = (moment: { minute: number; stoppageMinutes?: null | number | undefined }) =>
  moment.minute + (moment.stoppageMinutes ?? 0) / 100

/** The order of the clock. An event without a minute comes last, in the order it was given. */
export const byClock = (a: Moment, b: Moment) => {
  if (a.minute === null || b.minute === null) {
    return Number(a.minute === null) - Number(b.minute === null)
  }

  return clock({ ...a, minute: a.minute }) - clock({ ...b, minute: b.minute })
}

/** Whether the goals of both clubs add up to the result. */
export const goalsAddUp = (
  goals: readonly { ours: boolean }[],
  { goalsAgainst, goalsFor }: { goalsAgainst: null | number; goalsFor: null | number },
) => goals.filter((goal) => goal.ours).length === goalsFor && goals.filter((goal) => !goal.ours).length === goalsAgainst

/**
 * Whether the score after each goal is certain: every goal has a minute, and the goals of both
 * clubs add up to the result. Otherwise it would be wrong for the goals that follow. Two goals
 * in the same minute keep the order they were given in.
 */
export const isScoreCertain = (
  goals: readonly ScoredGoal[],
  result: { goalsAgainst: null | number; goalsFor: null | number },
) => goals.every((goal) => goal.minute !== null) && goalsAddUp(goals, result)

/**
 * The score after each goal, for goals in the order they were scored: the goals of the home
 * club and of the other one, as the header of a match has them. `home` says whether sc
 * Heerenveen played at home.
 */
export function scoresAfter(goals: readonly { ours: boolean }[], home: boolean): { away: number; home: number }[] {
  let ourGoals = 0
  let theirGoals = 0

  return goals.map(({ ours }) => {
    ourGoals += ours ? 1 : 0
    theirGoals += ours ? 0 : 1

    const [atHome, away] = homeFirst(home, ourGoals, theirGoals)

    return { away, home: atHome }
  })
}

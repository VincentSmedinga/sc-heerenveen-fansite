import { seasonOf } from '@fansite/db/season'
import { formatNumber } from '@fansite/design-system/number'

import { getDatabase } from '#src/database'
import { reasonOf } from '#src/errors'
import { fantestPath } from '#src/fans/fantest'
import { currentMonth, findEntry, loadMonthQuiz } from '#src/fans/fantest-entry'
import { fjouwerNames, fjouwerPath, fjouwerSquad, fjouwerState } from '#src/fans/fjouwer'
import { supporterFours } from '#src/fans/fjouwer-points'
import {
  rowOf as fjouwerRowOf,
  seasonRanking as fjouwerSeasonRanking,
  rankedSeasons as rankedFjouwerSeasons,
} from '#src/fans/fjouwer-ranking'
import { readOpenGame } from '#src/fans/open-games'
import { clubsOf, findPrediction, kickoffText, predictionPath, standsText } from '#src/fans/prediction'
import { matchRanking, placeText, rankedMatches, rowOf, seasonRanking } from '#src/fans/prediction-ranking'

import {
  type CardSupporter,
  closedTag,
  doneTag,
  type GameCardData,
  openTag,
  playerOf,
  roundPoints,
  todoTag,
} from './game-card-data'

// The cards of the Foarsizzing, Fjouwer and the Fankwis on the page Fans for a supporter who is
// logged in (issues 1646 and 2271). Each says what there is to do, or what the supporter did,
// and for the games with points what the last round brought. A game that can't be read is
// logged and leaves its card out, so the page goes on. The card of the Uitblinker is in
// uitblinker-card.ts.

const monthFormat = new Intl.DateTimeFormat('nl-NL', { month: 'long', timeZone: 'UTC' })

async function orNothing(game: string, read: () => Promise<GameCardData>): Promise<GameCardData | undefined> {
  try {
    return await read()
  } catch (error) {
    console.error(`Could not read the game ${game} for the page Fans: ${reasonOf(error)}`)

    return undefined
  }
}

/** "Kan tot zaterdag 16:45.", under the match of a game that is open. */
const closingNote = (closesAt: Date, now: Date) => `Kan tot ${kickoffText(closesAt, now)}.`

const lowerFirst = (text: string) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`

export function readFantestCard(supporter: CardSupporter | undefined, now = new Date()) {
  return orNothing('Fankwis', async () => {
    const { db } = getDatabase()
    const quiz = await loadMonthQuiz(db, now)
    const player = playerOf(supporter)
    const { month } = currentMonth(now)
    const entry = quiz === undefined || player === undefined ? undefined : await findEntry(db, player.id, quiz.id)
    const name = monthFormat.format(new Date(Date.UTC(2000, month - 1, 1)))
    const todo = quiz !== undefined && player !== undefined && entry === undefined

    return {
      action: todo
        ? { href: fantestPath, label: 'Doe de Fankwis', type: 'button' }
        : { href: fantestPath, label: 'Naar Fankwis', type: 'link' },
      game: 'fantest',
      heading: 'Fankwis',
      lines:
        quiz === undefined
          ? ['Er is nu geen Fankwis. De quizzen van toen kun je naspelen.']
          : [
              `De Fankwis van ${name}: ${formatNumber(quiz.questions.length)} vragen.`,
              ...(entry === undefined ? [] : [`Je score deze maand: ${entry.score} van ${quiz.questions.length}.`]),
            ],
      tag: quiz === undefined ? closedTag : todo ? todoTag : doneTag,
    }
  })
}

export function readFjouwerCard(supporter: CardSupporter | undefined, now = new Date()) {
  return orNothing('Fjouwer', async () => {
    const { db } = getDatabase()
    const open = await readOpenGame('fjouwer', now)
    const match = open === undefined || open.game === 'fantest' ? undefined : open.match
    const player = playerOf(supporter)
    const [state, squad, fours, seasons] = await Promise.all([
      match === undefined || player === undefined ? undefined : fjouwerState(db, player.id, match),
      match === undefined || player === undefined ? [] : fjouwerSquad(db, match),
      player === undefined ? [] : supporterFours(db, player.id, now),
      rankedFjouwerSeasons(),
    ])
    const season = seasonOf(now)
    const ranking = player !== undefined && seasons.includes(season) ? await fjouwerSeasonRanking(season) : undefined
    const names = await fjouwerNames(db, state?.four ?? [])
    const named = (ids: readonly number[]) => ids.flatMap((id) => names.get(id) ?? [])
    const inSquad = new Set(squad.map((member) => member.id))
    // A player who left the squad counts no more than one who was chosen ten times. While the
    // squad of the season is not known, there is nothing to hold the four against.
    const lost =
      state === undefined || squad.length === 0
        ? []
        : state.four.filter((id) => state.notCounting.includes(id) || !inSquad.has(id))
    const four = named(state?.four ?? [])
    const notCounting = named(lost)
    // A four that is inherited counts, as long as all four of them do.
    const done = state !== undefined && squad.length > 0 && state.four.length === 4 && lost.length === 0
    // Without a squad the page of the game has no form, so there is nothing to do yet.
    const todo = state !== undefined && squad.length > 0 && !done
    const last = fours.find((item) => item.ready)
    const row = ranking === undefined ? undefined : fjouwerRowOf(ranking, player?.id)
    const place = row === undefined ? undefined : `${placeText(row.place)} in de stand`

    return {
      action: todo
        ? { href: fjouwerPath, label: 'Kies je vier', type: 'button' }
        : { href: fjouwerPath, label: done ? 'Wijzig je vier' : 'Naar Fjouwer', type: 'link' },
      game: 'fjouwer',
      heading: 'Fjouwer',
      ...(last?.total === undefined
        ? {}
        : { lastRound: { ...(place === undefined ? {} : { place }), points: roundPoints(last.total) } }),
      lines:
        match === undefined
          ? ['Er is nu geen wedstrijd om je vier voor te kiezen.']
          : [
              ...(four.length === 0
                ? ['Kies de vier spelers die voor jou punten halen.']
                : [`Jouw vier: ${four.join(', ')}.`]),
              ...notCounting.map((name) => `${name} telt niet mee.`),
            ],
      tag: open === undefined ? closedTag : todo ? todoTag : openTag(open.closesAt, now),
    }
  })
}

export function readPrognoseCard(supporter: CardSupporter | undefined, now = new Date()) {
  return orNothing('Foarsizzing', async () => {
    const { db } = getDatabase()
    const open = await readOpenGame('prognose', now)
    const match = open === undefined || open.game === 'fantest' ? undefined : open.match
    const player = playerOf(supporter)
    const [saved, [lastRound]] = await Promise.all([
      match === undefined || player === undefined ? undefined : findPrediction(db, player.id, match.id),
      player === undefined ? [] : rankedMatches(),
    ])
    const [round, season] =
      lastRound === undefined || player === undefined
        ? [undefined, undefined]
        : await Promise.all([matchRanking(lastRound.id), seasonRanking(seasonOf(now))])
    const points = round === undefined ? undefined : rowOf(round, player?.id)?.total
    const place = season === undefined ? undefined : rowOf(season, player?.id)?.place
    const todo = match !== undefined && player !== undefined && saved === undefined

    return {
      action: todo
        ? { href: predictionPath, label: 'Voorspel', type: 'button' }
        : {
            href: predictionPath,
            label: saved === undefined ? 'Naar Foarsizzing' : 'Wijzig je voorspelling',
            type: 'link',
          },
      game: 'prognose',
      heading: 'Foarsizzing',
      ...(points === undefined
        ? {}
        : {
            lastRound: {
              ...(place === undefined ? {} : { place: `${placeText(place)} in de stand` }),
              points: roundPoints(points),
            },
          }),
      lines:
        match === undefined
          ? ['Er is nu geen wedstrijd die je kunt voorspellen.']
          : saved === undefined
            ? []
            : [`Jouw voorspelling: ${lowerFirst(standsText(saved))}.`],
      // The tag of an open game says when it closes, so only "Nog te doen" needs the line.
      ...(!todo || open === undefined ? {} : { note: closingNote(open.closesAt, now) }),
      tag: open === undefined ? closedTag : todo ? todoTag : openTag(open.closesAt, now),
      ...(match === undefined ? {} : { title: `${clubsOf(match).home} – ${clubsOf(match).away}` }),
    }
  })
}

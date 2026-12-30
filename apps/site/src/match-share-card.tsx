/* eslint-disable no-restricted-syntax -- `next/og` draws these elements on the server, and it
   draws no component of the design system. */
import { homeFirst } from '@fansite/design-system/score'
import { scoreBarLayout } from '@fansite/design-system/score-bar'

import { isScoreCertain } from './goal-score'
import { ShareCardFrame, shareCardSite, shareCardTextWidth, shareColours } from './share-card'
import { drawable, type FontWeight, textWidth } from './share-card-font'

// The share image of the page of a match (#2903): the competition and the day, the two clubs
// with the home club first, the goals and their scorers, and how the score ran. What we don't
// know is left out, and a match that is still being played has no stand.

/** What the card of a match says, before anything is left out for the room or the font. */
export type MatchCard = {
  competition: string
  /** The day as the card writes it, "wo 24 okt 2001". */
  day: string
  home: boolean
  /** The day as the alt text writes it, "woensdag 24 oktober 2001". */
  longDay: string
  opponent: string
  /** The round, only for a cup, a European match or play-offs. */
  round: string | undefined
  state: MatchCardState
}

export type MatchCardGoal = {
  minute: null | number
  /** Whether sc Heerenveen gains from the goal. */
  ours: boolean
  ownGoal: boolean
  penalty: boolean
  /** The scorer as the card names them: the surname, with a lead for a namesake. */
  scorer: string
  stoppageMinutes: null | number
}

export type MatchCardState =
  | {
      extraTime: boolean
      goals: MatchCardGoal[]
      goalsAgainst: number
      goalsFor: number
      kind: 'played'
      penalties: null | { against: number; for: number }
    }
  | {
      kind: 'to-play'
      stadium: string | undefined
      /** The kick-off, "20:00", or "uitgesteld" or "afgelast". */
      time: string | undefined
    }
  | { kind: 'unknown-result' }

/** A scorer on a line of the card: the name, and what follows it. */
type Entry = { detail: string; name: string }

type Played = Extract<MatchCardState, { kind: 'played' }>

type Scorer = { goals: MatchCardGoal[]; name: string }

const ourClub = 'sc Heerenveen'

/** The height inside the card, between its borders and its padding. */
const cardRoom = 462 - 2 - 28 - 26

/** The most lines the scorers of one club take. */
const scorerLines = 3

const scorerGap = 30
const scorerSize = 26
const timelineGap = 4
const timelineHeight = 40
const timelineSize = 22
/** The least room between a stand and the final score. */
const timelineSpace = 8

/** The measures of the card as designed, and tighter ones for many scorers. */
const roomy = { gap: 12, head: 90, line: 38, top: 22 }
const tight = { gap: 4, head: 66, line: 30, top: 8 }

/** The text of the image for `og:image:alt`: everything the card says. */
export function matchCardAlt(card: MatchCard) {
  const { state } = card
  const [first, second] = homeFirst(card.home, ourClub, card.opponent)
  const where = [card.competition, card.round, card.longDay].filter((part) => part !== undefined)

  if (state.kind === 'to-play') {
    const rest = [...where, state.time, state.stadium].filter((part) => part !== undefined)

    return `${first} tegen ${second}. ${rest.join(', ')}. ${shareCardSite}`
  }

  if (state.kind === 'unknown-result') {
    return `${first} tegen ${second}. ${where.join(', ')}. ${shareCardSite}`
  }

  const score = homeFirst(card.home, state.goalsFor, state.goalsAgainst).join('–')
  const extra = state.extraTime ? ', na verlenging' : ''
  const sentences = [`${first} ${score} ${second}${extra}${shootOutSentence(card, state)}.`, `${where.join(', ')}.`]
  const lists = [true, false]
    .map((atHome) => {
      const ours = atHome === card.home
      const list = scorersOf(state.goals, ours)
        .map((scorer) => {
          const words = { own: '(eigen doelpunt)', penalty: '(strafschop)', sign: "'" }

          return [scorer.name, joined(detailOf(scorer, words))].filter(Boolean).join(' ')
        })
        .join(', ')

      return { club: atHome ? first : second, list }
    })
    .filter(({ list }) => list !== '')

  sentences.push(...lists.map(({ club, list }, index) => `${index === 0 ? 'Doelpunten ' : ''}${club}: ${list}.`))

  const pieces = timelineOf(state)

  if (pieces !== undefined) {
    const scores = pieces.map((piece) => homeFirst(card.home, piece.goalsFor, piece.goalsAgainst).join('–'))

    sentences.push(`Verloop: ${scores.join(', ')}.`)
  }

  return [...sentences, shareCardSite].join(' ')
}

/**
 * The elements of the card. It is a function and not a component, so the mark of the card
 * (`shareCardVersion`) sees every word in it.
 */
export function matchCardElement(card: MatchCard) {
  return ShareCardFrame({
    children: [Kicker(card), ...(card.state.kind === 'to-play' ? ToPlay(card, card.state) : Result(card))],
  })
}

/**
 * The goals of a scorer, each as its minute with its marks, in the words of the card or of the
 * alt text. When a minute of more than one goal is unknown, the number of goals stands for
 * them, so none goes missing.
 */
function detailOf({ goals }: Scorer, words: { own: string; penalty: string; sign: string }) {
  if (goals.length > 1 && goals.some((goal) => goal.minute === null)) {
    const penalties = goals.filter((goal) => goal.penalty).length
    const marks = [
      penalties === 0 ? '' : `(${penalties}× ${words.penalty.replaceAll(/[()]/g, '')})`,
      goals.every((goal) => goal.ownGoal) ? words.own : '',
    ]

    return [[`${goals.length}×`, ...marks].filter(Boolean).join(' ')]
  }

  return goals
    .map((goal) => {
      const marks = [goal.penalty ? words.penalty : '', goal.ownGoal ? words.own : '']

      return [minuteOf(goal, words.sign), ...marks].filter(Boolean).join(' ')
    })
    .filter(Boolean)
}

function entryOf(scorer: Scorer): Entry {
  const detail = detailOf(scorer, { own: 'e.d.', penalty: '(pen.)', sign: '’' })

  return { detail: drawable(detail.join(' ')), name: drawable(scorer.name) }
}

/** The largest size up to `size` at which a text fits a width. */
function fitted(text: string, size: number, weight: FontWeight, room: number) {
  const width = textWidth(text, size, weight)

  return width <= room ? size : Math.floor((size * room) / width)
}

/** "45’ en 77’" as words: the last two with "en". */
function joined(parts: string[]) {
  return parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} en ${parts.at(-1)}`
}

function Kicker(card: MatchCard) {
  const first = drawable([card.competition, card.round].filter((part) => part !== undefined).join(', '))
  const { state } = card
  const notes: string[] = []

  if (state.kind === 'played') {
    if (state.extraTime) {
      notes.push('na verlenging')
    }
    if (state.penalties !== null) {
      notes.push(`strafschoppen ${homeFirst(card.home, state.penalties.for, state.penalties.against).join('–')}`)
    }
  }

  const aside = notes.join(', ')
  // A long round with extra time and a shoot-out is drawn smaller, so the line stays one.
  const width =
    textWidth(first, 26, 600) +
    26 +
    textWidth(drawable(card.day), 26, 400) +
    (aside === '' ? 0 : 26 + textWidth(aside, 26, 400))
  const size = width <= shareCardTextWidth ? 26 : Math.floor((26 * shareCardTextWidth) / width)

  return (
    <div key="kicker" style={{ display: 'flex', fontSize: size, justifyContent: 'space-between', lineHeight: '36px' }}>
      <div style={{ display: 'flex', gap: 26 }}>
        <div style={{ display: 'flex', fontWeight: 600 }}>{first}</div>
        <div style={{ color: shareColours['grey-600'], display: 'flex' }}>{drawable(card.day)}</div>
      </div>
      <div style={{ color: shareColours['grey-600'], display: 'flex' }}>{aside}</div>
    </div>
  )
}

/** The lines of the scorers of a club: with the minutes, without them, or cut off. */
function linesOf(scorers: Scorer[]): Entry[][] {
  const withMinutes = wrapped(scorers.map(entryOf))

  if (withMinutes.length <= scorerLines) {
    return withMinutes
  }

  const names = scorers.map((scorer) => ({ ...entryOf(scorer), detail: ownGoalOf(scorer) }))

  for (let shown = names.length; shown > 0; shown -= 1) {
    const rest = names.length - shown
    const lines = wrapped([...names.slice(0, shown), ...(rest === 0 ? [] : [{ detail: `en nog ${rest}`, name: '' }])])

    if (lines.length <= scorerLines) {
      return lines
    }
  }

  return []
}

/** The minute as the page writes it, "45+2", with the sign behind it; empty when unknown. */
function minuteOf({ minute, stoppageMinutes }: MatchCardGoal, sign: string) {
  if (minute === null) {
    return ''
  }

  return `${minute}${stoppageMinutes === null || stoppageMinutes === 0 ? '' : `+${stoppageMinutes}`}${sign}`
}

const ownGoalOf = ({ goals }: Scorer) => (goals.every((goal) => goal.ownGoal) ? 'e.d.' : '')

/** The two rows of a match that was played, or one without a known result. */
function Result(card: MatchCard) {
  const state = card.state.kind === 'played' ? card.state : undefined
  const clubs = homeFirst(card.home, true, false).map((ours) => {
    const lines = state === undefined ? [] : linesOf(scorersOf(state.goals, ours))

    return { lines, name: ours ? ourClub : card.opponent, ours }
  })
  const pieces = state === undefined ? undefined : timelineOf(state)
  const needed = (measure: typeof roomy) =>
    36 +
    measure.top +
    measure.gap +
    clubs.reduce((total, { lines }) => total + measure.head + lines.length * measure.line, 0) +
    (pieces === undefined ? 0 : timelineHeight)
  const measure = needed(roomy) <= cardRoom ? roomy : tight

  return [
    <div key="clubs" style={{ display: 'flex', flexDirection: 'column', gap: measure.gap, marginTop: measure.top }}>
      {clubs.map(({ lines, name, ours }) => (
        <div key={name} style={{ display: 'flex', flexDirection: 'column' }}>
          {Row(card, { height: measure.head, name, ours })}
          {lines.map((line, index) => (
            <div key={index} style={{ display: 'flex', fontSize: scorerSize, gap: scorerGap, height: measure.line }}>
              {line.map(({ detail, name: scorer }) => (
                <div key={`${scorer} ${detail}`} style={{ display: 'flex', gap: textWidth(' ', scorerSize, 400) }}>
                  <div style={{ color: shareColours['grey-800'], display: 'flex', fontWeight: 500 }}>{scorer}</div>
                  <div style={{ color: shareColours['grey-600'], display: 'flex', whiteSpace: 'nowrap' }}>{detail}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>,
    ...(state === undefined || pieces === undefined ? [] : [Timeline(card.home, pieces)]),
  ]
}

/** One club: the name, and at the right edge the goals, with the shoot-out before them. */
function Row(card: MatchCard, { height, name, ours }: { height: number; name: string; ours: boolean }) {
  const state = card.state.kind === 'played' ? card.state : undefined
  const goals = state === undefined ? undefined : ours ? state.goalsFor : state.goalsAgainst
  const decided = state?.penalties ?? (state && { against: state.goalsAgainst, for: state.goalsFor })
  const difference = decided === undefined ? 0 : (ours ? 1 : -1) * (decided.for - decided.against)
  const weight: FontWeight = difference > 0 ? 700 : difference < 0 ? 400 : 500
  const colour = difference < 0 ? shareColours['grey-700'] : shareColours['blue-900']
  const kicks = state?.penalties
  const kick = kicks ? `(${ours ? kicks.for : kicks.against})` : ''
  const figure = goals === undefined ? '' : String(goals)
  const figures = textWidth(figure, 80, weight) + (kick === '' ? 0 : textWidth(kick, 34, 400) + 18)
  const shown = drawable(name)

  return (
    <div style={{ alignItems: 'center', display: 'flex', height, justifyContent: 'space-between' }}>
      <div
        style={{
          color: colour,
          display: 'flex',
          fontSize: fitted(shown, 58, weight, shareCardTextWidth - figures - 24),
          fontWeight: weight,
          whiteSpace: 'nowrap',
        }}
      >
        {shown}
      </div>
      <div style={{ alignItems: 'center', display: 'flex' }}>
        {kick === '' ? null : (
          <div style={{ color: shareColours['grey-600'], display: 'flex', fontSize: 34, marginRight: 18 }}>{kick}</div>
        )}
        <div style={{ color: colour, display: 'flex', fontSize: 80, fontWeight: weight, lineHeight: 1 }}>{figure}</div>
      </div>
    </div>
  )
}

/** The scorers of a club, each once with their goals, in the order of the first one. */
function scorersOf(goals: readonly MatchCardGoal[], ours: boolean): Scorer[] {
  const scorers = new Map<string, Scorer>()
  const inOrder = goals
    .filter((goal) => goal.ours === ours)
    .toSorted(
      (first, second) =>
        (first.minute ?? 999) - (second.minute ?? 999) || (first.stoppageMinutes ?? 0) - (second.stoppageMinutes ?? 0),
    )

  for (const goal of inOrder) {
    const key = `${goal.ownGoal} ${goal.scorer}`
    const scorer = scorers.get(key) ?? { goals: [], name: goal.scorer }

    scorer.goals.push(goal)
    scorers.set(key, scorer)
  }

  return [...scorers.values()]
}

/** "; FC Twente won de strafschoppen met 4–5", the home club first; empty without kicks. */
function shootOutSentence(card: MatchCard, { penalties }: Played) {
  if (penalties === null) {
    return ''
  }

  const winner = penalties.for > penalties.against ? ourClub : card.opponent

  return `; ${winner} won de strafschoppen met ${homeFirst(card.home, penalties.for, penalties.against).join('–')}`
}

/**
 * How the score ran: the pieces of the bar of the page, as wide as they lasted, each with its
 * stand above it where that fits. The last piece always has its stand, the final score: on a
 * short piece it sticks out to the left, and a stand that it would cover is left out (#2926).
 */
function Timeline(home: boolean, pieces: ReturnType<typeof scoreBarLayout>['segments']) {
  const room = shareCardTextWidth - timelineGap * (pieces.length - 1)
  const total = pieces.reduce((sum, piece) => sum + piece.end - piece.start, 0)
  let at = 0
  const placed = pieces.map((piece) => {
    const width = ((piece.end - piece.start) / total) * room
    const score = homeFirst(home, piece.goalsFor, piece.goalsAgainst).join('–')
    const measured = textWidth(score, timelineSize, 400)
    const left = at

    at += width + timelineGap

    return { left, measured, piece, score, width }
  })
  const last = placed.at(-1)!
  // Where the final score starts: in the middle of its piece, or before it when it sticks out.
  const lastStart = last.left + Math.min((last.width - last.measured) / 2, last.width - last.measured)

  return (
    <div key="timeline" style={{ display: 'flex', gap: timelineGap, marginTop: 'auto' }}>
      {placed.map(({ left, measured, piece, score, width }) => {
        const isLast = piece === last.piece
        const fits = measured <= width && left + (width + measured) / 2 + timelineSpace <= lastStart
        const difference = piece.goalsFor - piece.goalsAgainst
        const colour = difference > 0 ? 'green-700' : difference < 0 ? 'red-700' : 'grey-550'

        return (
          <div key={piece.start} style={{ display: 'flex', flexDirection: 'column', width }}>
            <div
              style={{
                color: shareColours['grey-600'],
                display: 'flex',
                fontSize: timelineSize,
                height: 30,
                justifyContent: isLast && measured > width ? 'flex-end' : 'center',
                whiteSpace: 'nowrap',
              }}
            >
              {isLast || fits ? <div style={{ display: 'flex', flexShrink: 0 }}>{score}</div> : ''}
            </div>
            <div
              style={{
                backgroundColor: shareColours[colour],
                borderRadius: 3,
                display: 'flex',
                height: 10,
                opacity: 0.8,
              }}
            />
          </div>
        )
      })}
    </div>
  )
}

/** The pieces of the bar, or undefined when the score after each goal isn't certain. */
function timelineOf({ extraTime, goals, goalsAgainst, goalsFor }: Played) {
  if (!isScoreCertain(goals, { goalsAgainst, goalsFor })) {
    return undefined
  }

  return scoreBarLayout(
    goals.map((goal) => ({ minute: goal.minute ?? 0, ours: goal.ours, stoppageMinutes: goal.stoppageMinutes })),
    extraTime,
  ).segments
}

/** A match that has no stand to show: the clubs, the kick-off and the stadium. */
function ToPlay(card: MatchCard, { stadium, time }: Extract<MatchCardState, { kind: 'to-play' }>) {
  const [first, second] = homeFirst(card.home, ourClub, card.opponent).map((name) => drawable(name))
  const club = (name = '') => (
    <div
      style={{
        display: 'flex',
        fontSize: fitted(name, 62, 600, shareCardTextWidth),
        fontWeight: 600,
        height: 74,
        whiteSpace: 'nowrap',
      }}
    >
      {name}
    </div>
  )

  return [
    <div key="clubs" style={{ display: 'flex', flexDirection: 'column', marginTop: 36 }}>
      {club(first)}
      <div style={{ color: shareColours['grey-600'], display: 'flex', fontSize: 32, height: 46 }}>tegen</div>
      {club(second)}
    </div>,
    <div key="kickoff" style={{ alignItems: 'flex-end', display: 'flex', gap: 24, marginTop: 'auto' }}>
      {time === undefined ? null : (
        <div style={{ display: 'flex', fontSize: 80, fontWeight: 500, lineHeight: 1 }}>{drawable(time)}</div>
      )}
      <div style={{ color: shareColours['grey-600'], display: 'flex', fontSize: 26 }}>{drawable(stadium ?? '')}</div>
    </div>,
  ]
}

/** The entries over lines that fit the width of the card. */
function wrapped(entries: Entry[]) {
  const lines: Entry[][] = []
  let used = 0

  for (const entry of entries) {
    const width =
      textWidth(entry.name, scorerSize, 500) +
      textWidth(entry.name === '' || entry.detail === '' ? '' : ' ', scorerSize, 400) +
      textWidth(entry.detail, scorerSize, 400)
    const line = lines.at(-1)

    if (line !== undefined && used + scorerGap + width <= shareCardTextWidth) {
      line.push(entry)
      used += scorerGap + width
    } else {
      lines.push([entry])
      used = width
    }
  }

  return lines
}

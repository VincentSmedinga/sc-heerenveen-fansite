import type { ReactNode } from 'react'

import { useId } from 'react'

import { classNames } from '../classNames'
import { Football } from '../football/Football'

/**
 * The icons of a match and of its figures, by name: the events of a match first, then the
 * other columns of the tables. A goal, the cards, and coming on and going off are both, and
 * have one name.
 */
export const matchIconNames = [
  'goal',
  'ownGoal',
  'yellowCard',
  'redCard',
  'yellowRedCard',
  'substitution',
  'in',
  'out',
  'penaltyMissed',
  'assists',
  'average',
  'away',
  'cleanSheets',
  'conceded',
  'doubles',
  'drawn',
  'goalDifference',
  'goalInvolvement',
  'goalsFor',
  'hattricks',
  'home',
  'lost',
  'minutes',
  'minutesPerGoal',
  'penalties',
  'played',
  'playingTimeShare',
  'points',
  'pointsPerMatch',
  'seasons',
  'started',
  'substituteGoals',
  'wholeMatches',
  'won',
] as const

/** The two sizes: next to regular text, and larger for the kicks of a penalty shoot-out. */
export const matchIconSizes = ['text', 'large'] as const

export type MatchIconName = (typeof matchIconNames)[number]

export type MatchIconProps = {
  /**
   * A name for the icon, such as "Gele kaart". Leave it out where the page has the word beside
   * the icon: the icon is then hidden from assistive technology. Give it where no text stands
   * beside the icon, so it is named instead of silent.
   */
  label?: string | undefined
  /** Which icon. */
  name: MatchIconName
  /** `text` (default) is the size next to regular text, `large` is larger. */
  size?: MatchIconSize | undefined
}

export type MatchIconSize = (typeof matchIconSizes)[number]

const p = 'hf-match-icon'

// The upright pitch of the played matches: thin lines, a box at each end, no centre circle.
const Pitch = () => (
  <>
    <rect className={`${p}-line`} height="13.6" rx="1.5" width="10.8" x="2.6" y="1.2" />
    <path className={`${p}-line`} d="M2.6 8h10.8M5.6 1.2v2.4h4.8V1.2M5.6 14.8v-2.4h4.8v2.4" />
  </>
)

const signs = {
  arrowUp: 'M11.4 13.8V9.1M9.4 11l2-2 2 2',
  check: 'M9 11.4l1.8 1.8 3.4-3.7',
  cross: 'M9.7 9.7l3.3 3.3m0-3.3l-3.3 3.3',
  equals: 'M9.1 10.2h4.6M9.1 12.6h4.6',
  minus: 'M9 11.4h4.8',
  plus: 'M11.4 9v4.8M9 11.4h4.8',
  plusMinus: 'M11.4 8.5v3.3M9.8 10.15h3.2M9.8 13.7h3.2',
} as const

// Under an overlay (a badge, the small pitch of "per match") the drawing is cut away with a
// mask, so the overlay has a border that is transparent and the icon stands on any background.
const Cut = ({ children, hole }: { children: ReactNode; hole: ReactNode }) => {
  const mask = useId()

  return (
    <>
      <mask height="20" id={mask} maskUnits="userSpaceOnUse" width="20" x="-2" y="-2">
        <rect fill="#fff" height="20" width="20" x="-2" y="-2" />
        {hole}
      </mask>
      <g mask={`url(#${mask})`}>{children}</g>
    </>
  )
}

// A large badge with a sign: the result or the sign of the figure, over a drawing that is cut
// away round it. The sign repeats the colour.
const Badged = ({
  children,
  colour,
  sign,
}: {
  children: ReactNode
  colour: 'draw' | 'loss' | 'win'
  sign: keyof typeof signs
}) => (
  <>
    <Cut hole={<circle cx="11.4" cy="11.4" fill="#000" r="6.2" />}>{children}</Cut>
    <circle className={`${p}-${colour} ${p}-badge`} cx="11.4" cy="11.4" r="4.8" />
    <path className={`${p}-sign`} d={signs[sign]} />
  </>
)

// A small pitch at the bottom right: "per match". It has a box at each end like the big pitch,
// in thinner lines, and the drawing under it is cut away round it.
const PerMatchOver = ({ children }: { children: ReactNode }) => (
  <>
    <Cut hole={<rect fill="#000" height="8.2" rx="1.1" stroke="#000" strokeWidth="3.6" width="6" x="9.2" y="7.4" />}>
      {children}
    </Cut>
    <rect className={`${p}-line ${p}-small-line`} height="8.2" rx="1.1" width="6" x="9.2" y="7.4" />
    <path className={`${p}-line ${p}-small-line`} d="M9.2 11.5h6M11 7.4v1.3h2.4V7.4M11 15.6v-1.3h2.4v1.3" />
  </>
)

const Tally = () => (
  <path className={`${p}-line`} d="M3.4 2.6v10.8M6.5 2.6v10.8M9.6 2.6v10.8M12.7 2.6v10.8M1.6 11.6l13-7" />
)

// A goal with a net, in thin lines at half the opacity; the figure under it says what it is.
const Goal = () => (
  <>
    <path className={`${p}-net`} d="M5.5 2.5V9M8 2.5V9M10.5 2.5V9M2.5 5.5h11" />
    <path className={`${p}-line`} d="M2.5 9V2.5h11V9" />
  </>
)

const shirtPath =
  'M5.2 1.6L.9 3.9l1.8 3.6 1.5-.7V14.4h7.6V6.8l1.5.7 1.8-3.6-4.3-2.3C10.4 2.9 9.4 3.7 8 3.7S5.6 2.9 5.2 1.6z'

// The shirt of the starting line-up: one plain fill with a small 11 on it, a little left of
// the middle. The 11 is two painted strokes, not text. The rim in the colour of the text gives
// the shape its 3:1.
const Shirt = () => (
  <>
    <path className={`${p}-shirt ${p}-rim`} d={shirtPath} />
    <path className={`${p}-number`} d="M5.8 8L6.7 7.2V11.4M8.5 8L9.4 7.2V11.4" />
  </>
)

const card = (colour: 'red' | 'yellow') => (
  <rect className={`${p}-card ${p}-${colour}`} height="13" rx="1.5" width="9" x="3.5" y="1.5" />
)

const arrow = (direction: 'in' | 'out', d: string) => <path className={`${p}-arrow ${p}-arrow-${direction}`} d={d} />

// The football of the goals column. An own goal gets another colour in match-icon.css.
const ball = (own: boolean) => (
  <g className={classNames(`${p}-ball`, own && `${p}-own`)}>
    <Football />
  </g>
)

// All the drawings sit in a square of 16 by 16, upright: match-icon.css turns them. The
// colours come from classes, so the tokens and the theme decide them, not the code. Each
// drawing is a function, so every icon makes its own elements: a server component renders an
// element it gets twice only once, and two balls would then share the id of their clip.
const drawings: Record<MatchIconName, () => ReactNode> = {
  assists: () => (
    <>
      <path className={`${p}-boot ${p}-rim`} d="M2.4 4.6h4.4v2.4c2.4.3 4.9 1.2 6.4 2.3 1 .7 1.4 1.7 1.4 2.9H2.4z" />
      <path className={`${p}-line`} d="M4 12.9v1.1M7.2 12.9v1.1M10.4 12.9v1.1M13.3 12.9v1" />
    </>
  ),
  // The sign for an average, a circle with a stroke through it (Ø), for the column of a mean
  // score. Its line stands clear of the ring's ends, so it also reads at the size of text.
  average: () => (
    <>
      <circle className={`${p}-line`} cx="8" cy="8" r="5.4" />
      <path className={`${p}-line`} d="M3.2 12.8L12.8 3.2" />
    </>
  ),
  // A bus from the front, for a match away: the window, two lights, two mirrors and two wheels,
  // which are thicker than the other lines.
  away: () => (
    <>
      <rect className={`${p}-line`} height="11" rx="2.2" width="10" x="3" y="1.6" />
      <path className={`${p}-line`} d="M3 8h10M6.3 3.8h3.4M1.4 5v2.6M14.6 5v2.6" />
      <circle className={`${p}-fill`} cx="5.6" cy="10.4" r="0.95" />
      <circle className={`${p}-fill`} cx="10.4" cy="10.4" r="0.95" />
      <path className={`${p}-line ${p}-wheel`} d="M5 12.8v1.7M11 12.8v1.7" />
    </>
  ),
  cleanSheets: () => (
    <>
      <Goal />
      <ellipse className={`${p}-line`} cx="8" cy="12.9" rx="1.5" ry="2.1" />
    </>
  ),
  conceded: () => (
    <Badged colour="loss" sign="minus">
      <Football />
    </Badged>
  ),
  // Two balls, one for each goal, drawn as the three of the hattricks.
  doubles: () => (
    <>
      <Football cx={4.6} cy={8} detail={false} r={3.4} />
      <Football cx={11.4} cy={8} detail={false} r={3.4} />
    </>
  ),
  drawn: () => (
    <Badged colour="draw" sign="equals">
      <Pitch />
    </Badged>
  ),
  goal: () => ball(false),
  goalDifference: () => (
    <Badged colour="draw" sign="plusMinus">
      <Football />
    </Badged>
  ),
  // The boot of the assists at full size, with a small ball above its toe, cut free from the
  // boot by a ring: a kick that becomes a goal, for the total of goals and assists. The ball is
  // too small for seams, so it has only its rim and its pentagon.
  goalInvolvement: () => (
    <>
      <Cut hole={<circle cx="11.8" cy="4.2" fill="#000" r="5.5" />}>{drawings.assists()}</Cut>
      <g className={`${p}-ball`}>
        <Football cx={11.8} cy={4.2} detail={false} r={4.2} />
      </g>
    </>
  ),
  goalsFor: () => (
    <Badged colour="win" sign="plus">
      <Football />
    </Badged>
  ),
  hattricks: () => (
    <>
      <Football cx={4.6} cy={4.9} detail={false} r={3.4} />
      <Football cx={11.4} cy={4.9} detail={false} r={3.4} />
      <Football cx={8} cy={11.2} detail={false} r={3.4} />
    </>
  ),
  // A house with a roof that overhangs and a door, for a match at home.
  home: () => <path className={`${p}-line`} d="M1.5 7.8L8 2.1l6.5 5.7M3.4 6.4v7.5h9.2V6.4M6.5 13.9V9.7h3v4.2" />,
  in: () => arrow('in', 'M8 13V3.5M4 7.5l4-4 4 4'),
  lost: () => (
    <Badged colour="loss" sign="cross">
      <Pitch />
    </Badged>
  ),
  minutes: () => (
    <>
      <circle className={`${p}-line`} cx="8" cy="9" r="5.8" />
      <path className={`${p}-line`} d="M8 5.6V9l2.3 1.4M6.4 1.2h3.2M8 1.4v1.8" />
    </>
  ),
  // The clock of the minutes with a small ball cut in at the bottom right: the time it takes to
  // score. The hand stays up and to the left, clear of the ball, which has only its rim and its
  // pentagon at this size.
  minutesPerGoal: () => (
    <>
      <Cut hole={<circle cx="11.8" cy="11.8" fill="#000" r="5.5" />}>
        <path className={`${p}-line`} d="M5.8 1.3h3.2M7.4 1.5v1.6" />
        <circle className={`${p}-line`} cx="7.4" cy="8.6" r="5.6" />
        <path className={`${p}-line`} d="M7.4 5.2V8.6H4.4" />
      </Cut>
      <g className={`${p}-ball`}>
        <Football cx={11.8} cy={11.8} detail={false} r={4.2} />
      </g>
    </>
  ),
  out: () => arrow('out', 'M8 3v9.5M4 8.5l4 4 4-4'),
  // The ball of a goal in the colour of a loss, with an arrow that turns back at the bottom
  // right: a goal against your own team differs by its shape as well as its colour. The arrow
  // has no badge round it, so it is large enough to see at the size of text.
  ownGoal: () => (
    <>
      <Cut hole={<circle cx="11.6" cy="11.4" fill="#000" r="6.4" />}>{ball(true)}</Cut>
      <path className={`${p}-turn`} d="M10 9.8h2.6a2.5 2.5 0 0 1 0 5H9.4" />
      <path className={`${p}-turn-head`} d="M6.4 9.8l4.2-3.6v7.2z" />
    </>
  ),
  penalties: () => (
    <>
      <Goal />
      <circle className={`${p}-fill`} cx="8" cy="13.2" r="1.6" />
    </>
  ),
  // A ring with a cross through it: a kick that did not score.
  penaltyMissed: () => (
    <>
      <circle className={`${p}-ring`} cx="8" cy="8" r="6" />
      <path className={`${p}-cross`} d="M5.6 5.6l4.8 4.8m0-4.8l-4.8 4.8" />
    </>
  ),
  played: () => <Pitch />,
  // The clock of the minutes without a hand, with a share filled inside it, from 12 o'clock
  // clockwise and clear of the ring: the share of the playing time.
  playingTimeShare: () => (
    <>
      <circle className={`${p}-line`} cx="8" cy="9" r="5.8" />
      <path className={`${p}-line`} d="M6.4 1.2h3.2M8 1.4v1.8" />
      <path className={`${p}-fill`} d="M8 9V5.1A3.9 3.9 0 1 1 4.1 9z" />
    </>
  ),
  points: () => <Tally />,
  pointsPerMatch: () => (
    <PerMatchOver>
      <Tally />
    </PerMatchOver>
  ),
  redCard: () => card('red'),
  seasons: () => (
    <>
      <rect className={`${p}-line`} height="11.2" rx="1.6" width="12.4" x="1.8" y="3" />
      <path className={`${p}-line`} d="M1.8 6.6h12.4M5.2 1.4v3M10.8 1.4v3" />
      <path className={`${p}-fill`} d="M4.3 9h1.8v1.8H4.3zM7.1 9h1.8v1.8H7.1zM9.9 9h1.8v1.8H9.9z" />
    </>
  ),
  started: () => <Shirt />,
  // The ball of `goalsFor` with a green badge and an arrow up in it instead of the plus: a goal
  // by a substitute.
  substituteGoals: () => (
    <Badged colour="win" sign="arrowUp">
      <Football />
    </Badged>
  ),
  // Two arrows in one icon: the player who comes on goes up, the one who goes off goes down.
  substitution: () => (
    <>
      {arrow('in', 'M5 14V3.5M2.2 6.3L5 3.5l2.8 2.8')}
      {arrow('out', 'M11 2v10.5m-2.8-2.8L11 12.5l2.8-2.8')}
    </>
  ),
  // "90" in a ring, drawn with strokes and not as text, so it needs no font: a whole match.
  wholeMatches: () => (
    <>
      <circle className={`${p}-line`} cx="8" cy="8" r="6.8" />
      <g className={`${p}-digits`}>
        <ellipse className={`${p}-line`} cx="5.9" cy="6.9" rx="1.2" ry="1.3" />
        <path className={`${p}-line`} d="M7.1 6.9v1.9c0 1-.5 1.7-1.4 1.7" />
        <ellipse className={`${p}-line`} cx="10.3" cy="8.2" rx="1.35" ry="2" />
      </g>
    </>
  ),
  won: () => (
    <Badged colour="win" sign="check">
      <Pitch />
    </Badged>
  ),
  yellowCard: () => card('yellow'),
  // A yellow and a red card, half over each other: the red lies on the yellow.
  yellowRedCard: () => (
    <>
      <rect className={`${p}-card ${p}-yellow`} height="11" rx="1.5" width="8" x="2" y="1.5" />
      <rect className={`${p}-card ${p}-red`} height="11" rx="1.5" width="8" x="6.5" y="3.5" />
    </>
  ),
}

/**
 * The icon of an event in a match or of a column of a table, one drawing for each meaning: a
 * goal in a report is the ball of the goals column. Most icons have a shape of their own. The
 * yellow and the red card differ only in colour, and their fills differ at least 3:1 in
 * brightness, so they stay apart without seeing the colour. Elsewhere colour repeats a shape
 * (a check, a cross, a minus, the arrow of an own goal). The icon knows no words: the page,
 * the header or the legend writes them, and the icon is hidden from assistive technology. Give
 * it a `label` where no text stands beside it, and it becomes an image with that name. It is
 * as large as the text beside it (in `em`) and turned 8 degrees clockwise.
 */
export const MatchIcon = ({ label, name, size = 'text' }: MatchIconProps) => (
  <svg
    aria-hidden={label === undefined ? 'true' : undefined}
    aria-label={label}
    className={classNames(p, size === 'large' && `${p}-large`)}
    focusable="false"
    // Without the style sheet the icon is as large as the text, not as wide as the page.
    height="1em"
    role={label === undefined ? undefined : 'img'}
    viewBox="0 0 16 16"
    width="1em"
  >
    {drawings[name]()}
  </svg>
)

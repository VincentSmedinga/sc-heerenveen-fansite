import type { ReactNode } from 'react'

import { classNames } from '../classNames'
import { Football } from '../football/Football'
import { pompebledPath, pompebledRotation } from '../logo/Pompebled'
import { winnerMarks } from '../winner/winnerMarkPaths'

/** The icons of the design system, by name. */
export const iconNames = [
  'arrow-down',
  'arrow-left',
  'arrow-right',
  'arrow-up',
  'ball',
  'bus',
  'camera',
  'chart',
  'check',
  'crystal-ball',
  'document',
  'envelope',
  'external-link',
  'house',
  'link',
  'moon',
  'person-plus',
  'plus',
  'save',
  'search',
  'spark',
  'speech',
  'sun',
  'tactics-board',
  'trash',
  'winner-mark',
] as const

/** The icons that have two drawings, a line and a filled one. */
export const filledIconNames = ['bus', 'house', 'moon', 'sun'] as const

/** The two drawings of an icon: only the line, or filled. */
export const iconAppearances = ['line', 'filled'] as const

export type FilledIconName = (typeof filledIconNames)[number]

export type IconAppearance = (typeof iconAppearances)[number]

export type IconName = (typeof iconNames)[number]

export type IconProps =
  | {
      /**
       * `line` (default) is only the line, `filled` fills the shape. The filled one has the
       * colour of the text as well.
       */
      appearance?: IconAppearance
      /** The icon that has a filled drawing as well: `appearance` chooses between them. */
      name: FilledIconName
    }
  | {
      appearance?: 'line'
      // Every name, not only those without a filled drawing: TypeScript gives up on matching
      // a list of more than 25 names against a union that splits it.
      name: IconName
    }

// The house and the bus, for a match at home and away, are turned like the icons of a match
// (match-icon.css), in their own drawing: the other icons stand upright.
const turned = 'rotate(8 8 8)'

// The view box of the small mark of an Uitblinker, scaled and moved into the 16 by 16 square.
const [markX = 0, markY = 0, markSize = 16] = winnerMarks.small.viewBox.split(' ').map(Number)
const winnerMarkTransform = `scale(${16 / markSize}) translate(${-markX} ${-markY})`

// A bus from the front: the body with its window, which stays open in the filled drawing, and
// below it the wheels and at the sides the mirrors. Only the line drawing has the two lights,
// which would not show in a filled body.
const Bus = ({ lights }: { lights: boolean }) => (
  <g transform={turned}>
    <path d="M5 2.5h6A1.5 1.5 0 0 1 12.5 4v8h-9V4A1.5 1.5 0 0 1 5 2.5zM5.25 4.75v3h5.5v-3z" fillRule="evenodd" />
    {lights && <path d="M5.75 10h.01M10.25 10h.01" />}
    <path d="M5.25 12v1.75M10.75 12v1.75M1.75 5.25v2M14.25 5.25v2" />
  </g>
)

// The drawings share one style: a line of the same width with round ends and round corners, no
// fill (only the football has filled pentagons, and the mark of an Uitblinker is a filled leaf
// with dots), and nothing that reaches the edge of the square they are drawn in. The filled
// drawing of the sun, the moon, the house and the bus is the same paths with a fill. Lines
// without an area, such as the rays of the sun, stay lines; the roof of the house has no fill,
// and the filled bus has no lights.
const drawings: Record<Exclude<IconName, 'ball' | 'bus'>, ReactNode> = {
  'arrow-down': (
    <>
      <path d="M8 2.5v11" />
      <path d="M3.5 9 8 13.5 12.5 9" />
    </>
  ),
  'arrow-left': (
    <>
      <path d="M13.5 8h-11" />
      <path d="M7 3.5 2.5 8 7 12.5" />
    </>
  ),
  'arrow-right': (
    <>
      <path d="M2.5 8h11" />
      <path d="M9 3.5 13.5 8 9 12.5" />
    </>
  ),
  'arrow-up': (
    <>
      <path d="M8 13.5v-11" />
      <path d="M3.5 7 8 2.5 12.5 7" />
    </>
  ),
  // A camera from the front: the body with the bump of the viewfinder on top, and the lens.
  camera: (
    <>
      <path d="M3.5 4.5h2l1-2h3l1 2h2A1.5 1.5 0 0 1 14 6v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 12V6a1.5 1.5 0 0 1 1.5-1.5Z" />
      <circle cx="8" cy="9" r="2.25" />
    </>
  ),
  // Three bars on the corner of two axes: a chart of numbers, such as the visit.
  chart: (
    <>
      <path d="M2.5 2.5v11h11" />
      <path d="M6 11V8" />
      <path d="M8.75 11V5.5" />
      <path d="M11.5 11V7" />
    </>
  ),
  // A tick: done.
  check: <path d="M3 8.5 6.5 12 13 4.5" />,
  // A crystal ball on its foot, with a highlight: the game Foarsizzing.
  'crystal-ball': (
    <>
      <circle cx="8" cy="6.5" r="4.5" />
      <path d="M5.5 6a2.5 2.5 0 0 1 2-2" />
      <path d="M5.5 10.5 4 13.5h8l-1.5-3" />
    </>
  ),
  // A page with a folded corner and two lines of text: an article.
  document: (
    <>
      <path d="M4 2.5h5.5l3 3V13a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5Z" />
      <path d="M9.5 2.5v3h3" />
      <path d="M5.5 8.5h5" />
      <path d="M5.5 11h5" />
    </>
  ),
  envelope: (
    <>
      <path d="M3.5 3.5h9a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11V5a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="m2.5 5 5.5 4 5.5-4" />
    </>
  ),
  'external-link': (
    <>
      <path d="M9.5 2.5h4v4" />
      <path d="M13.5 2.5 7.5 8.5" />
      <path d="M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />
    </>
  ),
  // A house with a door, and over it a roof that overhangs. The roof is a line also in the
  // filled drawing, and the door stays a notch in it.
  house: (
    <g transform={turned}>
      <path d="M3.5 13.5V6.5L8 2.75l4.5 3.75v7h-3V10h-3v3.5z" />
      <path d="M2 7.75l6-5 6 5" fill="none" />
    </g>
  ),
  // Two links of a chain on the diagonal, from the bottom left to the top right, joined by a
  // short bar through the middle.
  link: (
    <>
      <path d="M6.5 9.5 9.5 6.5" />
      <path d="M7.4 5.1 8.2 4.3a2.75 2.75 0 0 1 3.9 3.9l-1.6 1.6" />
      <path d="M8.6 10.9 7.8 11.7a2.75 2.75 0 0 1-3.9-3.9l1.6-1.6" />
    </>
  ),
  moon: <path d="M13.5 9.5a5.5 5.5 0 0 1-7-7 5.5 5.5 0 1 0 7 7Z" />,
  // A person in a ring, with a small plus at the bottom right: to make an account.
  'person-plus': (
    <>
      <circle cx="7" cy="7" r="5.25" />
      <circle cx="7" cy="5.75" r="1.6" />
      <path d="M4 10c.4-1.3 1.6-2 3-2s2.6.7 3 2" />
      <path d="M12.5 10.75v3.5" />
      <path d="M10.75 12.5h3.5" />
    </>
  ),
  plus: (
    <>
      <path d="M8 2.5v11" />
      <path d="M2.5 8h11" />
    </>
  ),
  // A floppy disk, as everyone knows it: the body with a cut corner, the label slot on top and
  // the label at the bottom.
  save: (
    <>
      <path d="M3.5 2.5h7l3 3v7a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z" />
      <path d="M5.5 2.5v3h4.5v-3" />
      <path d="M5 13.5v-4h6v4" />
    </>
  ),
  // A magnifying glass with its handle at the bottom left, behind the text of a link to a
  // search.
  search: (
    <>
      <circle cx="9" cy="7" r="4.5" />
      <path d="m5.75 10.25-3.25 3.25" />
    </>
  ),
  // A spark of four points with a small plus at the top right: a language model wrote it.
  spark: (
    <>
      <path d="M6.5 3.5 8 7.5l4 1.5-4 1.5-1.5 4-1.5-4L1 9l4-1.5z" />
      <path d="M12.5 1.5v4M10.5 3.5h4" />
    </>
  ),
  // A speech bubble with a tail at the bottom left and two lines in it: a message.
  speech: (
    <>
      <path d="M3.5 2.5h9A1.5 1.5 0 0 1 14 4v5.5a1.5 1.5 0 0 1-1.5 1.5H8l-3 2.5V11H3.5A1.5 1.5 0 0 1 2 9.5V4a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="M5 5.5h6" />
      <path d="M5 8h3.5" />
    </>
  ),
  sun: (
    <>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1" />
      <path d="M8 13.5v1" />
      <path d="M1.5 8h1" />
      <path d="M13.5 8h1" />
      <path d="m3.4 3.4.7.7" />
      <path d="m11.9 11.9.7.7" />
      <path d="m12.6 3.4-.7.7" />
      <path d="m4.1 11.9-.7.7" />
    </>
  ),
  // A board with a player to pick (a circle), one of the other side (a cross) and the run
  // from one to the other: the game Fjouwer.
  'tactics-board': (
    <>
      <path d="M3.5 2.5h9A1.5 1.5 0 0 1 14 4v8a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 12V4a1.5 1.5 0 0 1 1.5-1.5Z" />
      <circle cx="5.5" cy="10.5" r="1.25" />
      <path d="m9.5 4.5 2.5 2.5M12 4.5 9.5 7" />
      <path d="M5 7.5c.25-2 1.25-2.75 2.5-2.5" />
    </>
  ),
  // A bin: the lid with its handle, the bin that narrows at the bottom, and two lines in it.
  trash: (
    <>
      <path d="M2.5 4.5h11" />
      <path d="M6 4.5V3a.5.5 0 0 1 .5-.5h3a.5.5 0 0 1 .5.5v1.5" />
      <path d="m4 4.5.6 8.2a1 1 0 0 0 1 .8h4.8a1 1 0 0 0 1-.8l.6-8.2" />
      <path d="M6.75 7v4" />
      <path d="M9.25 7v4" />
    </>
  ),
  // The pompeblêd with eleven dots, the mark of an Uitblinker (winnerMarkPaths.ts), filled and
  // without the rim, in the colour of the text: the game Uitblinker. Its own coordinates are
  // scaled into the square of the icons.
  'winner-mark': (
    <g transform={winnerMarkTransform}>
      <path d={winnerMarks.small.beams} strokeWidth={winnerMarks.small.beamWidth} />
      <path d={pompebledPath} fill="currentColor" stroke="none" transform={`rotate(${pompebledRotation})`} />
    </g>
  ),
}

/**
 * A small icon, drawn here as an SVG: nothing loads from elsewhere, and it takes the colour of
 * the text around it, also under the mouse, with the focus and in forced colours. A link or a
 * button is named by its own text alone, so the icon is hidden from assistive technology and is
 * never the only sign of something. The size, the space beside it and its place in the line are
 * in icon.css. The `width` and `height` of 1em are for a page without the style sheet, such as
 * during a deploy: the icon is then as large as the text, not as wide as the page. Every CSS
 * rule wins from them. The icon is not exported from the package: Link, Button, IconButton,
 * SegmentedControl, NewsItem, Navigation, AiLabel, a Heading with an anchor, the button for an
 * image of a Card, Page.TopLink, Tile and SourcesDisclosure draw it for the visitor.
 * ThemeButton draws its own sun and moon, because they turn into each other.
 */
export const Icon = ({ appearance = 'line', name }: IconProps) => (
  <svg
    aria-hidden="true"
    className={classNames('hf-icon', name === 'winner-mark' && 'hf-icon-winner-mark')}
    fill={appearance === 'filled' ? 'currentColor' : 'none'}
    focusable="false"
    height="1em"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
    viewBox="0 0 16 16"
    width="1em"
  >
    {name === 'ball' ? (
      // The football of the goals column, in one colour: that of the other icons (icon.css). It
      // is as wide as the other drawings, and its rim is as thick as their lines, scaled with
      // the ball. It is made anew for every icon: a server component renders an element it gets
      // twice only once, and two balls would then share the id of their clip.
      <Football r={6.25} rimWidth="inherit" surface={false} />
    ) : name === 'bus' ? (
      <Bus lights={appearance === 'line'} />
    ) : (
      drawings[name]
    )}
  </svg>
)

import type { ComponentPropsWithoutRef, CSSProperties } from 'react'

import { classNames } from '../classNames'
import { Link } from '../link/Link'

/**
 * The tones of a match he played: the four parts of how a player played, as in `SplitBar`, from
 * the most playing time to the least.
 */
export const matchBarsTones = ['whole', 'substituted', 'came-on', 'sent-off'] as const

/**
 * One place of a row, for one match. A match he played is a bar standing on the ground, as
 * high as its share of a full bar (from 0 to 1), in a tone; with a height of `null` nobody
 * knows his minutes, and it is a sliver in its tone with a question mark above it.
 * `not-played` is only the baseline.
 * `no-line-up` is a match without a line-up: places of that kind that follow each other are
 * drawn as one run, a grey line on the ground with a small question mark above it.
 */
export type MatchBarsPlace = 'no-line-up' | 'not-played' | { height: null | number; tone: MatchBarsTone }

export type MatchBarsProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /**
   * How many places every row has room for, so the places of all rows are as wide and stand
   * under each other. A row with fewer places leaves the rest empty. A row with more places
   * than this makes room for them.
   */
  places: number
  /** The rows, in the order the page gives them. */
  rows: readonly MatchBarsRow[]
}

/** A row: its label, and its places or a short text in their stead ("geen opstellingen"). */
export type MatchBarsRow = {
  /**
   * Where the label goes, such as the page of the season. Without it the label is plain text.
   */
  href?: string | undefined
  label: string
  /** What a screen reader hears before the label of a link, such as `Speeltijd van`. */
  linkPrefix?: string | undefined
} & ({ places: readonly MatchBarsPlace[] } | { text: string })

export type MatchBarsTone = (typeof matchBarsTones)[number]

/** The class of a tone: split-bar.css has the fills, so a bar has the colour of its part. */
const toneClass = (tone: MatchBarsTone) => `hf-split-bar-tone-${tone}`

/** A share from 0 to 1; a number outside that is held to its edge. */
const share = (height: number) => Math.min(1, Math.max(0, Number.isFinite(height) ? height : 0))

/** A place to draw: a match, or a run of `count` matches without a line-up after each other. */
type Drawn = Exclude<MatchBarsPlace, 'no-line-up'> | { count: number; run: 'no-line-up' }

/** The places of a row, with every run of matches without a line-up taken together. */
const drawn = (places: readonly MatchBarsPlace[]) =>
  places.reduce<Drawn[]>((all, place) => {
    const last = all.at(-1)

    if (place !== 'no-line-up') all.push(place)
    else if (typeof last === 'object' && 'run' in last) last.count += 1
    else all.push({ count: 1, run: 'no-line-up' })

    return all
  }, [])

const Place = ({ place }: { place: Drawn }) => {
  if (place === 'not-played') return <span className="hf-match-bars-place hf-match-bars-not-played" />
  if ('run' in place)
    return (
      <span
        className="hf-match-bars-place hf-match-bars-no-line-up"
        style={{ '--hf-match-bars-run': place.count } as CSSProperties}
      />
    )

  return (
    <span
      className={classNames(
        'hf-match-bars-place',
        'hf-match-bars-bar',
        place.height === null && 'hf-match-bars-unknown',
        toneClass(place.tone),
      )}
      style={{ '--hf-match-bars-share': share(place.height ?? 0) } as CSSProperties}
    />
  )
}

/**
 * Rows of small bars, a row per label (such as a season) and a place per match, in the order
 * the page gives them. All rows have as many places, so the places stand under each other. A
 * place is a bar he played, as high as its share and in a tone of `SplitBar`, a match he didn't
 * play (only the baseline), or a match without a line-up. Matches without a line-up that follow
 * each other are one run: a grey line on the ground, with a small question mark above it where
 * the run is wide enough. A row can have a short text in place of its bars.
 *
 * It is decoration (`aria-hidden`), like `SplitBar`: the page says the same in words, such as a
 * sentence per row for a screen reader. A label with an `href` is a link, which a screen reader
 * and the keyboard do reach; the rest stays hidden. match-bars.css gives the look: the label
 * goes above its row where it doesn't fit beside the bars.
 */
export const MatchBars = ({ className, places, rows, style, ...props }: MatchBarsProps) => {
  const count = Math.max(1, places, ...rows.map((row) => ('places' in row ? row.places.length : 0)))

  // With a link in a row, only the decoration around the links is hidden.
  const linked = rows.some((row) => row.href !== undefined)
  const hidden = linked ? true : undefined

  return (
    <div
      {...props}
      aria-hidden={linked ? undefined : true}
      className={classNames('hf-match-bars', className)}
      style={{ ...style, '--hf-match-bars-places': count } as CSSProperties}
    >
      <div className="hf-match-bars-rows">
        {rows.map((row, index) => (
          <div className="hf-match-bars-row" key={`${row.label}-${index}`}>
            {row.href === undefined ? (
              <span aria-hidden={hidden} className="hf-match-bars-label">
                {row.label}
              </span>
            ) : (
              <span className="hf-match-bars-label">
                <Link href={row.href}>
                  {row.linkPrefix === undefined ? null : (
                    <span className="hf-visually-hidden">{`${row.linkPrefix} `}</span>
                  )}
                  {row.label}
                </Link>
              </span>
            )}
            {'places' in row ? (
              <span aria-hidden={hidden} className="hf-match-bars-places">
                {drawn(row.places).map((place, at) => (
                  // A place has no identity of its own but its position in the row.
                  <Place key={at} place={place} />
                ))}
              </span>
            ) : (
              <span aria-hidden={hidden} className="hf-match-bars-text">
                {row.text}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * A part of the legend: its word, and the tone or the kind of place its swatch shows. `bench`
 * is no kind of place of a row: it keys the grey part of a `SplitBar` above the rows, the
 * matches on the bench.
 */
export type MatchBarsLegendPart = {
  label: string
  place: 'bench' | 'no-line-up' | 'not-played' | 'unknown' | MatchBarsTone
}

export type MatchBarsLegendProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The parts, in the order of the legend. Give only the parts the rows have. */
  parts: readonly MatchBarsLegendPart[]
}

const swatchClass = (place: MatchBarsLegendPart['place']) => {
  // The grey of the part of a `SplitBar` with the tone `theirs`.
  if (place === 'bench') return classNames('hf-match-bars-swatch-bar', 'hf-split-bar-tone-theirs')
  if (place === 'not-played') return 'hf-match-bars-swatch-not-played'
  if (place === 'no-line-up') return 'hf-match-bars-swatch-no-line-up'
  // Hatched in the grey of `theirs`: the bars themselves keep the tone of their part.
  if (place === 'unknown') return 'hf-match-bars-swatch-unknown'

  return classNames('hf-match-bars-swatch-bar', toneClass(place))
}

/**
 * The key of the rows, and of a `SplitBar` with the same tones above them: a small swatch and a
 * word for each part the page gives, in its order. The square of a tone has its colour, the one
 * of the bench the grey of its part, the one of Niet gespeeld the colour of the baseline, and
 * Geen opstelling is a piece of the grey line with the question mark above it. It is decoration
 * (`aria-hidden`), like the rows and the bar.
 */
const Legend = ({ className, parts, ...props }: MatchBarsLegendProps) => (
  <div {...props} aria-hidden="true" className={classNames('hf-match-bars-legend', className)}>
    {parts.map(({ label, place }) => (
      <span className="hf-match-bars-legend-item" key={place}>
        <span className={classNames('hf-match-bars-swatch', swatchClass(place))} />
        {label}
      </span>
    ))}
  </div>
)

// The name in React's developer tools and in the code examples in Storybook.
Legend.displayName = 'MatchBars.Legend'

MatchBars.Legend = Legend

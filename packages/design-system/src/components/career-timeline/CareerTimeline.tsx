import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { dotted } from '../dot-line/DotLine'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { ShirtNumber } from '../shirt-number/ShirtNumber'
import { ShortMatch, type ShortMatchProps } from '../short-match/ShortMatch'
import { Tag } from '../tag/Tag'

/** A moment of a season: a match, and a line below it. */
export type CareerMoment = {
  /** The match, as `ShortMatch` shows it. With `href` in it the whole line is the link. */
  match: ShortMatchProps
  /** The line below the match, such as `10 april 2004 · hattrick in zeven minuten`. */
  note: string
}

/** One period at the club, with the seasons in it. */
export type CareerPeriod = {
  /**
   * The line for the gap between this period and the one below it, such as
   * `2010/11: niet in de selectie`. The page writes it. Leave it out for the bottom period.
   */
  gap?: string
  /** The seasons of the period, in the order of the page: the newest or the oldest first. */
  seasons: readonly CareerSeason[]
  /** The years of the period as they are shown, such as `2007–2010`. It is the heading. */
  years: string
}

/** One season of a career. Everything except the season may be left out. */
export type CareerSeason = {
  /** The competitions of the season, such as `Eredivisie en KNVB beker`. */
  competitions?: string
  /** Marks the season that is running now with the label "Dit seizoen". */
  current?: boolean
  /** Where the season is. */
  href: string
  /** A moment worth a link, such as a hat-trick. */
  moment?: CareerMoment
  /** The shirt number, such as `35`. The component writes it as a `ShirtNumber`. */
  number?: string
  /** The number he wore before it, when it changed during the season. */
  previousNumber?: string
  /** A short remark, such as `Geen opstellingen van dit seizoen.` */
  remark?: string
  /** The season as it is shown, such as `2007/08`. It is the text of the link. */
  season: string
}

export type CareerTimelineProps = Omit<ComponentPropsWithoutRef<'ol'>, 'children'> & {
  /** The level of the heading of a period (`h2` or `h3`). The seasons are a level below it. */
  level: 2 | 3
  /** The periods, in the order of the page: the newest or the oldest first. */
  periods: readonly CareerPeriod[]
}

/**
 * The career of a player at the club, from period to period and from season to season, with a
 * gap between two periods in a line of its own. Periods and seasons are lists with a heading
 * each, so a screen reader reads the timeline as a list. The line and the rings are decoration
 * that career-timeline.css draws, and a screen reader doesn't see them. An empty part leaves no
 * empty line.
 */
export const CareerTimeline = ({ className, level, periods, ...props }: CareerTimelineProps) => (
  <ol {...props} className={classNames('hf-career', className)}>
    {periods.map(({ gap, seasons, years }) => (
      <li className="hf-career-period" key={years}>
        <Heading appearance={3} level={level}>
          {years}
        </Heading>
        <ol className="hf-career-seasons">
          {seasons.map(({ competitions, current, href, moment, number, previousNumber, remark, season }) => (
            <li className="hf-career-season" key={season}>
              <div className="hf-career-head">
                <Heading className="hf-career-season-heading" level={(level + 1) as 3 | 4}>
                  <Link href={href}>{season}</Link>
                </Heading>
                {number === undefined ? null : (
                  <span className="hf-meta hf-career-number">
                    <ShirtNumber number={number} previous={previousNumber} />
                  </span>
                )}
                {current ? <Tag tone="highlight">Dit seizoen</Tag> : null}
              </div>
              {competitions === undefined ? null : (
                <p className="hf-meta hf-career-competitions">{dotted(competitions)}</p>
              )}
              {moment === undefined ? null : (
                <p className="hf-career-moment">
                  <ShortMatch {...moment.match} />
                  <span className="hf-meta hf-career-moment-note">{dotted(moment.note)}</span>
                </p>
              )}
              {remark === undefined ? null : <p className="hf-meta hf-text-remark hf-career-remark">{remark}</p>}
            </li>
          ))}
        </ol>
        {gap === undefined ? null : <p className="hf-meta hf-career-gap">{gap}</p>}
      </li>
    ))}
  </ol>
)

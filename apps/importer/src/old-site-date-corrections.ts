import type { Competition } from '@fansite/db/schema'

/**
 * A date in the files of the old fansite that is wrong, and the date that is right (#1631).
 * The step `matches` pairs a stored match with the file by club and date, so it can't find the
 * match whose date changes by itself: this list says which stored date the new one replaces.
 * `pnpm export:old-site` applies it too, since the old database still has the old date, so a
 * line stays.
 */
export type OldSiteDateCorrection = {
  /** The club code of the old database, the part of the match code before the dot. */
  clubCode: string
  competition: Competition
  /** The date of the old database, which a match of an earlier import has, as `YYYY-MM-DD`. */
  from: string
  home: boolean
  season: string
  /** Where the right date comes from. */
  source: string
  /** The date the file has, and the match gets. */
  to: string
}

export const oldSiteDateCorrections: readonly OldSiteDateCorrection[] = [
  {
    clubCode: 'rbcroosendaal',
    competition: 'Eerste divisie',
    from: '1992-03-28',
    home: true,
    season: '1992/93',
    source: 'Nederlandse Wikipedia',
    to: '1993-03-28',
  },
  {
    clubCode: 'heraclesalmelo',
    competition: 'Eredivisie',
    from: '2007-01-27',
    home: true,
    season: '2006/07',
    source: 'Nederlandse Wikipedia',
    to: '2007-01-26',
  },
  {
    clubCode: 'vvgeldrop',
    competition: 'KNVB Beker',
    from: '1990-10-01',
    home: false,
    season: '1990/91',
    source: 'Nederlandse Wikipedia',
    to: '1990-10-14',
  },
  {
    clubCode: 'psv',
    competition: 'KNVB Beker',
    from: '1991-11-17',
    home: true,
    season: '1991/92',
    source: 'Nederlandse Wikipedia',
    to: '1991-11-16',
  },
  {
    clubCode: 'doskampen',
    competition: 'KNVB Beker',
    from: '1994-09-30',
    home: false,
    season: '1994/95',
    source: 'Nederlandse Wikipedia',
    to: '1994-09-03',
  },
  {
    clubCode: 'hzvv',
    competition: 'KNVB Beker',
    from: '1994-10-02',
    home: true,
    season: '1994/95',
    source: 'Nederlandse Wikipedia',
    to: '1994-09-06',
  },
  {
    clubCode: 'sneek',
    competition: 'KNVB Beker',
    from: '1996-07-01',
    home: false,
    season: '1996/97',
    source: 'Nederlandse Wikipedia',
    to: '1996-09-18',
  },
  {
    clubCode: 'vvog',
    competition: 'KNVB Beker',
    from: '1997-09-01',
    home: false,
    season: '1997/98',
    source: 'Nederlandse Wikipedia',
    to: '1997-08-16',
  },
  {
    clubCode: 'fortunasittard',
    competition: 'KNVB Beker',
    from: '1998-03-30',
    home: true,
    season: '1997/98',
    source: 'Nederlandse Wikipedia',
    to: '1998-03-31',
  },
]

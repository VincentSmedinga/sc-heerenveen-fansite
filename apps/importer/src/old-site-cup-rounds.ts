/**
 * The round of each cup match of the files of the old fansite, from 1990/91 to 2006/07 (#1866).
 * The files know only a number, so the step `matches` used to write `Wedstrijd 1`. The names
 * here are the ones of the Dutch Wikipedia, in the spelling of the cup matches that come from
 * Wikipedia (#1397): `Eerste ronde` to `Vierde ronde`, `Achtste finale`, `Kwartfinale`,
 * `Halve finale`, `Finale`, `Groepsfase, wedstrijd N` and `Verliezersfinale`.
 *
 * The seasons are finished and the pages of Wikipedia have three layouts and four group
 * stages, so this is a list of 58 lines, not a reader of the pages. A test keeps it against the
 * files: every cup match of the files is in it once, and no line fits another match.
 */

/** The names a round of an old cup match can have. */
export const oldSiteCupRoundNames = [
  'Eerste ronde',
  'Tweede ronde',
  'Derde ronde',
  'Vierde ronde',
  'Achtste finale',
  'Kwartfinale',
  'Halve finale',
  'Finale',
  'Groepsfase, wedstrijd 1',
  'Groepsfase, wedstrijd 2',
  'Groepsfase, wedstrijd 3',
  'Verliezersfinale',
] as const

export type OldSiteCupRound = {
  /** The club code of the old database, the part of the match code before the dot. */
  clubCode: string
  /** Set where the file has the side or the score wrong. */
  correction?: OldSiteCupSideCorrection
  /** The date of the match in the file, as `YYYY-MM-DD`: the date of Wikipedia. */
  date: string
  /** Whether the file says sc Heerenveen played at home. */
  home: boolean
  round: (typeof oldSiteCupRoundNames)[number]
  /** The season as the database has it, such as `1996/97`. */
  season: string
}

/**
 * How Wikipedia has a match that the file has wrong: who was at home, and whether the file
 * wrote the score the other way round (sc Heerenveen first where Wikipedia has the home side
 * first, or the opposite). The step reads the match as Wikipedia has it.
 */
export type OldSiteCupSideCorrection = {
  /** Whether sc Heerenveen played at home, as Wikipedia has it. */
  home: boolean
  /** Whether the two scores of the file (full time and half-time) change places. */
  swapResult: boolean
}

/** The source of every line: the pages `KNVB Beker <season>` of the Dutch Wikipedia. */
export const oldSiteCupRoundsSource = 'Nederlandse Wikipedia'

export const oldSiteCupRounds: readonly OldSiteCupRound[] = [
  { clubCode: 'vvgeldrop', date: '1990-10-14', home: false, round: 'Eerste ronde', season: '1990/91' },
  { clubCode: 'vvrozenburg', date: '1991-10-12', home: false, round: 'Tweede ronde', season: '1991/92' },
  { clubCode: 'psv', date: '1991-11-16', home: true, round: 'Derde ronde', season: '1991/92' },
  {
    clubCode: 'gvvv',
    correction: { home: true, swapResult: true },
    date: '1992-09-29',
    home: false,
    round: 'Tweede ronde',
    season: '1992/93',
  },
  { clubCode: 'cambuurleeuwarden', date: '1992-10-28', home: false, round: 'Derde ronde', season: '1992/93' },
  { clubCode: 'fortunasittard', date: '1992-12-15', home: false, round: 'Vierde ronde', season: '1992/93' },
  { clubCode: 'psv', date: '1993-02-17', home: true, round: 'Kwartfinale', season: '1992/93' },
  { clubCode: 'fcdenbosch', date: '1993-03-30', home: true, round: 'Halve finale', season: '1992/93' },
  { clubCode: 'ajax', date: '1993-05-20', home: false, round: 'Finale', season: '1992/93' },
  { clubCode: 'sdvbarneveld', date: '1993-10-09', home: false, round: 'Tweede ronde', season: '1993/94' },
  { clubCode: 'ajax', date: '1993-11-10', home: false, round: 'Derde ronde', season: '1993/94' },
  {
    clubCode: 'cambuurleeuwarden',
    date: '1994-08-23',
    home: false,
    round: 'Groepsfase, wedstrijd 1',
    season: '1994/95',
  },
  { clubCode: 'doskampen', date: '1994-09-03', home: false, round: 'Groepsfase, wedstrijd 2', season: '1994/95' },
  { clubCode: 'hzvv', date: '1994-09-06', home: true, round: 'Groepsfase, wedstrijd 3', season: '1994/95' },
  { clubCode: 'cambuurleeuwarden', date: '1994-10-05', home: true, round: 'Tweede ronde', season: '1994/95' },
  { clubCode: 'psv', date: '1994-11-30', home: false, round: 'Achtste finale', season: '1994/95' },
  { clubCode: 'nac', date: '1995-02-24', home: true, round: 'Kwartfinale', season: '1994/95' },
  { clubCode: 'feyenoord', date: '1995-03-22', home: true, round: 'Halve finale', season: '1994/95' },
  {
    clubCode: 'emmen',
    correction: { home: true, swapResult: false },
    date: '1995-08-12',
    home: false,
    round: 'Groepsfase, wedstrijd 1',
    season: '1995/96',
  },
  { clubCode: 'heraclesalmelo', date: '1995-09-02', home: false, round: 'Groepsfase, wedstrijd 2', season: '1995/96' },
  { clubCode: 'svurk', date: '1995-09-16', home: false, round: 'Groepsfase, wedstrijd 3', season: '1995/96' },
  { clubCode: 'cambuurleeuwarden', date: '1995-11-29', home: false, round: 'Tweede ronde', season: '1995/96' },
  { clubCode: 'sneek', date: '1996-09-18', home: false, round: 'Groepsfase, wedstrijd 3', season: '1996/97' },
  {
    clubCode: 'cambuurleeuwarden',
    date: '1996-08-16',
    home: true,
    round: 'Groepsfase, wedstrijd 1',
    season: '1996/97',
  },
  { clubCode: 'svurk', date: '1996-08-31', home: false, round: 'Groepsfase, wedstrijd 2', season: '1996/97' },
  { clubCode: 'toposs', date: '1996-11-27', home: true, round: 'Tweede ronde', season: '1996/97' },
  { clubCode: 'nec', date: '1997-02-08', home: true, round: 'Achtste finale', season: '1996/97' },
  { clubCode: 'feyenoord', date: '1997-03-12', home: true, round: 'Kwartfinale', season: '1996/97' },
  { clubCode: 'helmondsport', date: '1997-04-17', home: true, round: 'Halve finale', season: '1996/97' },
  { clubCode: 'rodajc', date: '1997-05-08', home: false, round: 'Finale', season: '1996/97' },
  {
    clubCode: 'cambuurleeuwarden',
    date: '1997-08-12',
    home: true,
    round: 'Groepsfase, wedstrijd 1',
    season: '1997/98',
  },
  { clubCode: 'drachtsterboys', date: '1997-08-27', home: false, round: 'Groepsfase, wedstrijd 3', season: '1997/98' },
  { clubCode: 'vvog', date: '1997-08-16', home: false, round: 'Groepsfase, wedstrijd 2', season: '1997/98' },
  { clubCode: 'eindhoven', date: '1997-11-19', home: true, round: 'Tweede ronde', season: '1997/98' },
  {
    clubCode: 'nec',
    correction: { home: false, swapResult: true },
    date: '1998-02-11',
    home: true,
    round: 'Achtste finale',
    season: '1997/98',
  },
  { clubCode: 'fortunasittard', date: '1998-03-31', home: true, round: 'Kwartfinale', season: '1997/98' },
  { clubCode: 'ajax', date: '1998-05-07', home: false, round: 'Halve finale', season: '1997/98' },
  { clubCode: 'fctwente', date: '1998-05-14', home: true, round: 'Verliezersfinale', season: '1997/98' },
  { clubCode: 'emmen', date: '1998-12-09', home: false, round: 'Tweede ronde', season: '1998/99' },
  { clubCode: 'degraafschap', date: '1999-10-05', home: true, round: 'Tweede ronde', season: '1999/00' },
  { clubCode: 'nec', date: '1999-10-30', home: true, round: 'Derde ronde', season: '1999/00' },
  { clubCode: 'vvv', date: '2001-01-27', home: false, round: 'Achtste finale', season: '2000/01' },
  { clubCode: 'feyenoord', date: '2001-03-14', home: true, round: 'Kwartfinale', season: '2000/01' },
  { clubCode: 'psv', date: '2001-04-11', home: true, round: 'Halve finale', season: '2000/01' },
  { clubCode: 'willemii', date: '2001-09-19', home: true, round: 'Tweede ronde', season: '2001/02' },
  { clubCode: 'bvveendam', date: '2001-11-06', home: false, round: 'Derde ronde', season: '2001/02' },
  { clubCode: 'rodajc', date: '2001-12-11', home: false, round: 'Achtste finale', season: '2001/02' },
  { clubCode: 'fcutrecht', date: '2002-01-30', home: false, round: 'Kwartfinale', season: '2001/02' },
  { clubCode: 'stormvogelstelstar', date: '2003-02-04', home: false, round: 'Achtste finale', season: '2002/03' },
  { clubCode: 'psv', date: '2003-03-05', home: false, round: 'Kwartfinale', season: '2002/03' },
  { clubCode: 'sdcputten', date: '2003-09-01', home: false, round: 'Eerste ronde', season: '2003/04' },
  { clubCode: 'az', date: '2003-09-23', home: true, round: 'Tweede ronde', season: '2003/04' },
  { clubCode: 'stormvogelstelstar', date: '2003-10-28', home: true, round: 'Derde ronde', season: '2003/04' },
  { clubCode: 'nec', date: '2003-12-17', home: true, round: 'Achtste finale', season: '2003/04' },
  { clubCode: 'ajax', date: '2005-01-27', home: false, round: 'Achtste finale', season: '2004/05' },
  { clubCode: 'vvv', date: '2005-12-20', home: true, round: 'Achtste finale', season: '2005/06' },
  { clubCode: 'ajax', date: '2006-02-02', home: true, round: 'Kwartfinale', season: '2005/06' },
  { clubCode: 'rodajc', date: '2006-09-21', home: true, round: 'Tweede ronde', season: '2006/07' },
]

/** The line of the list for a cup match of the files, found on season, club, side and date. */
export function cupRoundOf(
  match: { clubCode: string; date: string; home: boolean; season: string },
  rounds: readonly OldSiteCupRound[] = oldSiteCupRounds,
): OldSiteCupRound | undefined {
  return rounds.find(
    (line) =>
      line.season === match.season &&
      line.clubCode === match.clubCode &&
      line.home === match.home &&
      line.date === match.date,
  )
}

import type { PublicStaff } from '@fansite/db/queries'

type Precision = PublicStaff['startPrecision']

const coach = (
  name: string,
  start: [string, Precision],
  end: [null | string, null | Precision],
  interim = false,
): PublicStaff => ({
  endDate: end[0],
  endPrecision: end[1],
  interim,
  name,
  startDate: start[0],
  startPrecision: start[1],
  wikipediaPage: null,
})

/**
 * The 18 periods of the head coaches of sc Heerenveen from 1 July 1990, as the table with the
 * staff has them (the copy of acceptance of 25 November 2026, with the dates of #1973): public
 * facts, with the dates that are known to the month or the year only, the periods that overlap
 * and the gap of a few days (3 to 5 February 2010). In the order they began.
 */
export const realCoaches: PublicStaff[] = [
  coach('Fritz Korbach', ['1990-07-01', 'day'], ['1992-10-01', 'month']),
  coach('Foppe de Haan', ['1992-10-01', 'month'], ['2004-06-30', 'day']),
  coach('Gertjan Verbeek', ['2004-07-01', 'day'], ['2008-06-30', 'day']),
  coach('Trond Sollied', ['2008-07-01', 'month'], ['2009-08-31', 'day']),
  coach('Jan de Jonge', ['2009-09-01', 'day'], ['2010-02-03', 'day'], true),
  coach('Jan Everse', ['2010-02-05', 'day'], ['2010-06-30', 'day'], true),
  coach('Ron Jans', ['2010-07-01', 'day'], ['2012-06-30', 'day']),
  coach('Marco van Basten', ['2012-07-01', 'month'], ['2014-07-01', 'month']),
  coach('Dwight Lodeweges', ['2014-01-01', 'year'], ['2015-10-20', 'day']),
  coach('Foppe de Haan', ['2015-10-21', 'day'], ['2016-06-30', 'day'], true),
  coach('Jurgen Streppel', ['2016-07-01', 'day'], ['2018-06-30', 'day']),
  coach('Jan Olde Riekerink', ['2018-01-01', 'year'], ['2019-04-10', 'day']),
  coach('Johnny Jansen', ['2019-04-10', 'day'], ['2022-01-24', 'day']),
  coach('Ole Tobiassen', ['2022-02-04', 'day'], ['2022-06-30', 'day'], true),
  coach('Kees van Wonderen', ['2022-07-01', 'day'], ['2024-06-30', 'day']),
  coach('Robin van Persie', ['2024-01-01', 'year'], ['2025-02-23', 'day']),
  coach('Henk Brugge', ['2025-02-01', 'month'], ['2025-03-20', 'day'], true),
  coach('Robin Veldman', ['2025-03-21', 'day'], [null, null]),
]

const format = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Europe/Amsterdam',
  year: 'numeric',
})

/** The day in Dutch time as `2026-11-01`: a visit just after midnight there is a new day. */
export const dutchDay = (now: Date) => format.format(now)

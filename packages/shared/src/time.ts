/*
 * The one way the site and the mails write a time of day (#2169): "20:00", by the Dutch clock
 * of 24 hours and without "uur", as the style guide in the chapter Redactie says.
 */

const format = new Intl.DateTimeFormat('nl-NL', {
  hour: '2-digit',
  hourCycle: 'h23',
  minute: '2-digit',
  timeZone: 'Europe/Amsterdam',
})

/** The time of day of a moment in the Netherlands, in summer and in winter time: `20:00`. */
export const formatTime = (moment: Date | number) => format.format(moment)

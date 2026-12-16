/*
 * For the tests of a short weekday right before a time (#2170): what is on screen and what a
 * screen reader gets of the HTML of a render. The `Time` of the design system writes both.
 */

const wordsOf = (html: string) => html.replaceAll('<!-- -->', '').replaceAll(/<[^>]*>/g, '')

/** The words on screen: without what is hidden from the eye. */
export const seen = (html: string) => wordsOf(html.replaceAll(/<span class="hf-visually-hidden">[^<]*<\/span>/g, ''))

/** The words a screen reader gets: without what is hidden from it. */
export const heard = (html: string) => wordsOf(html.replaceAll(/<span aria-hidden="true">[^<]*<\/span>/g, ''))

/** Every `time` element, with its value for machines and its words. */
export const timesOf = (html: string) =>
  [...html.matchAll(/<time [^>]*?dateTime="([^"]*)"[^>]*>(.*?)<\/time>/g)].map(([, dateTime = '', content = '']) => ({
    dateTime,
    heard: heard(content),
    seen: seen(content),
  }))

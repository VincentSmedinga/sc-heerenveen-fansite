/**
 * The one place that writes a number for a reader, the Dutch way: a point from 1.000 on, also
 * with four digits, and a comma before the decimals (#1760). Use it for every count a visitor
 * or an editor reads or hears. A year, a season, a date, a time, a minute of a match, a shirt
 * number and an id are no counts and keep their digits, and so do addresses, attributes and
 * the values of form fields.
 */

const dutch = new Intl.NumberFormat('nl-NL')

/** The formatters with a fixed number of decimals, made once each. */
const withDecimals = new Map<number, Intl.NumberFormat>()

/**
 * A number as the Dutch write it: `1.419`. With `decimals` it has exactly that many digits
 * after the comma, as an average has: `1,85`. Without it, a number that is not whole keeps
 * the digits it has, three at most.
 */
export function formatNumber(value: number, decimals?: number): string {
  if (decimals === undefined) {
    return dutch.format(value)
  }

  let format = withDecimals.get(decimals)

  if (format === undefined) {
    format = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })
    withDecimals.set(decimals, format)
  }

  return format.format(value)
}

const percent = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0, style: 'percent' })

/** A share of a whole, from 0 to 1, as a whole percentage: `0.42` is `42%`. */
export const formatPercent = (share: number): string => percent.format(share)

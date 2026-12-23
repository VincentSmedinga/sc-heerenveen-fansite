export type ShirtNumberProps = {
  /** The number he wears, or wore, at the end of the season. */
  number: number | string
  /** The number he wore before it, when it changed during the season. */
  previous?: number | string | undefined
}

/**
 * A shirt number in running text, such as `nr. 22`, or `nr. 22 → 1` when it changed during a
 * season. A screen reader hears "rugnummer 22, daarna 1" in place of the short word and the
 * arrow. The spaces don't break, so the numbers and the arrow stay on one line.
 */
export const ShirtNumber = ({ number, previous }: ShirtNumberProps) => {
  const changed = previous !== undefined && String(previous) !== String(number)

  return (
    <>
      <span aria-hidden="true">{changed ? `nr.\u00a0${previous}\u00a0→\u00a0${number}` : `nr.\u00a0${number}`}</span>
      <span className="hf-visually-hidden">
        {changed ? `rugnummer ${previous}, daarna ${number}` : `rugnummer ${number}`}
      </span>
    </>
  )
}

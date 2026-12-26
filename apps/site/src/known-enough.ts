/**
 * The percentage from which what we know of a season is enough to rank it (#2609, #2610):
 * the goals with an assist, or the goals whose scorer we know.
 */
export const knownEnoughPercent = 70

/** Whether `known` is at least `knownEnoughPercent` per cent of `total`. */
// Whole numbers, so exactly 70% counts and no rounding decides.
export const isKnownEnough = (known: number, total: number) => known * 100 >= total * knownEnoughPercent

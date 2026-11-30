import { formatNumber } from '@fansite/design-system/number'

/** A count with its noun, for the admin: `1 gat`, `1.419 gaten`. */
export const plural = (count: number, one: string, many: string) => `${formatNumber(count)} ${count === 1 ? one : many}`

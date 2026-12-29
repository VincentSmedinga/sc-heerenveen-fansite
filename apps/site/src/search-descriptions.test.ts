import { describe, expect, it } from 'vitest'

import { pages as listed } from './pages'

// The number of the first team reads as part of the season that follows it, so no description
// for search engines has it (#2863).
const sources = import.meta.glob(['./app/**/*.tsx', './*.tsx', '!**/*.test.tsx'], {
  eager: true,
  import: 'default',
  query: '?raw',
}) as Record<string, string>

describe('the descriptions for search engines', () => {
  it('name sc Heerenveen without the number of the team', () => {
    const numbered = Object.entries(sources).flatMap(([file, source]) =>
      source
        .split('\n')
        .filter((line) => /(?:description|[`']).*sc Heerenveen 1\b(?![–-])/u.test(line))
        .map(() => file),
    )

    expect(numbered).toEqual([])
  })

  it('has no number of the team in the list of pages either', () => {
    expect(listed.map((page) => page.description).filter((text) => /sc Heerenveen 1\b/u.test(text))).toEqual([])
  })
})

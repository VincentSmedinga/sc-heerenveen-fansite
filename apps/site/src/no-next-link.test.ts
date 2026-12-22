import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// The site has no link of Next.js (docs/beslissingen/site.md, decision of 4 November 2026): it
// would preload pages that a visitor never opens.
describe('links', () => {
  it('are not links of Next.js, which preload pages that a visitor never opens', () => {
    const root = `${import.meta.dirname}/../../..`
    const uses = ['apps/site/src', 'packages/design-system/src']
      .flatMap((folder) => readdirSync(`${root}/${folder}`, { recursive: true, withFileTypes: true }))
      .filter((entry) => entry.isFile() && /\.tsx?$/u.test(entry.name))
      .filter((entry) => !entry.name.startsWith('no-next-link.test'))
      .filter((entry) => /from 'next\/link'/u.test(readFileSync(`${entry.parentPath}/${entry.name}`, 'utf8')))
      .map((entry) => `${entry.parentPath}/${entry.name}`)

    expect(uses).toEqual([])
  })
})

// The hints of the editors are never public (#2507): only these files may read them.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const allowed = [
  'app/beheer/personen/[id]/[[...deel]]/page.tsx',
  'beheer/biography-hints.ts',
  // The sheet of the commands, which no page shows.
  'player-fact-sheet.ts',
  'player-hints.ts',
]

describe('the hints for a biography', () => {
  it('are read by the admin and the introductions commands only', () => {
    const root = import.meta.dirname
    const readers = readdirSync(root, { encoding: 'utf8', recursive: true })
      .filter((file) => /\.tsx?$/u.test(file) && !/\.test\.tsx?$/u.test(file))
      .filter((file) => /biographyHints\b|readBiographyHints/u.test(readFileSync(join(root, file), 'utf8')))
      .map((file) => relative(root, join(root, file)))

    expect(readers.filter((file) => !allowed.includes(file))).toEqual([])
  })
})

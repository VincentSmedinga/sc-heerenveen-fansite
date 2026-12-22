import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// The kept readings of the pages of players (#2367) are the same for every visitor, so a file
// that makes one reads no cookie and no header.

const src = import.meta.dirname

const keeping = readdirSync(src, { encoding: 'utf8', recursive: true })
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
  .filter((file) => /\bplayerCache\(/.test(readFileSync(path.join(src, file), 'utf8')))

describe('the files with kept readings of players', () => {
  it('are found', () => {
    expect(keeping).toEqual(expect.arrayContaining(['player-against.ts', 'player-page.ts', 'player-seasons.ts']))
  })

  it('import no next/headers', () => {
    expect(keeping.filter((file) => readFileSync(path.join(src, file), 'utf8').includes("'next/headers'"))).toEqual([])
  })
})

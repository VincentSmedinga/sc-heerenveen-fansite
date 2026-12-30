import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// The pages under /fans are short, so none has the bar "Op deze pagina:" (#2972). This reads
// the files of the section, so a new page or slot with the bar fails here too.

const source = join(import.meta.dirname)

const filesOf = (folder: string) =>
  readdirSync(join(source, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !/\.test\.tsx?$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))

describe('the pages under /fans and the bar "Op deze pagina:"', () => {
  it('have no route in the slot of the bar', () => {
    expect(existsSync(join(source, 'app/@shortcuts/fans'))).toBe(false)
  })

  it('draw no bar themselves', () => {
    const files = [...filesOf('app/fans'), ...filesOf('fans')]
    const withBar = files.filter((file) =>
      /Page\.Shortcuts|cardShortcuts|contentShortcuts/.test(readFileSync(file, 'utf8')),
    )

    expect(files.length).toBeGreaterThan(0)
    expect(withBar).toEqual([])
  })
})

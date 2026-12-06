import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
const css = read('short-line.css')

describe('short-line.css', () => {
  it('has no colour of an outcome and no bar of its own', () => {
    expect(css).not.toMatch(/outcome/u)
    expect(css).not.toMatch(/background/u)
  })

  it('lets the line wrap and break long names, so the page never scrolls sideways', () => {
    expect(css).toMatch(/flex-wrap: wrap/u)
    expect(css).toMatch(/overflow-wrap: anywhere/u)
  })
})

describe('the period of a short line', () => {
  const when = /\.hf-short-line-when \{([^}]*)\}/u.exec(css)?.[1] ?? ''

  it('gets narrower and breaks when it is wider than the line, and never grows (#1791)', () => {
    expect(when).toContain('flex: 0 1 auto;')
    expect(when).not.toContain('flex: none;')
  })

  it('has a least width that is never more than the line, also in a short staff line', () => {
    expect(when).toContain('min-inline-size: min(4.5rem, 100%);')
    expect(read('../short-staff/short-staff.css')).toContain('min-inline-size: min(9.5rem, 100%);')
  })
})

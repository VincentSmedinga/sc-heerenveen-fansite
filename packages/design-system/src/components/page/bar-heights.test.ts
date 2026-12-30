import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// The bars at the top of a page are high in steps of 4 pixels, with their lines counted in
// (#2962). jsdom lays nothing out, so this adds up the sizes in the CSS, at the default text
// size of 16px.
const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replace(/\/\*.*?\*\//gs, '')
const space = read('../../tokens/space.css')
const layout = read('../../tokens/layout.css')
const typography = read('../../tokens/typography.css')
const page = read('page.css')

const px = (rem: string | undefined) => Number(rem) * 16
const step = (name: string) => px(space.match(new RegExp(`--hf-space-${name}: ([\\d.]+)rem;`))?.[1])

describe('the header on a wide screen', () => {
  const wordmark = px(typography.match(/--hf-wordmark-font-size: clamp\([^)]*, ([\d.]+)rem\);/)?.[1])
  const [, times, parts] =
    layout.match(/--hf-logo-mark-size: calc\(var\(--hf-wordmark-font-size\) \* (\d+) \/ (\d+)\);/) ?? []
  const shield = (wordmark * Number(times)) / Number(parts)

  it('has a shield of 56px', () => {
    expect(shield).toBe(56)
  })

  it('is 76px high at the top of a page: 16px above the shield and 4px below it', () => {
    expect(page).toContain('padding-block: max(var(--hf-space-m), env(safe-area-inset-top, 0px)) var(--hf-space-xs);')
    expect(step('m') + shield + step('xs')).toBe(76)
  })
})

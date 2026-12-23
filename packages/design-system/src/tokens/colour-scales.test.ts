import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { scales } from '../docs/tokens'

const css = readFileSync(join(import.meta.dirname, 'colour.css'), 'utf8')

describe('the colour pages of Storybook', () => {
  it('list every step of grey in colour.css, also 550', () => {
    const declared = [...css.matchAll(/--hf-colour-grey-(\d+):/gu)].map(([, step]) => Number(step))

    expect(declared).toContain(550)
    expect(scales.find(({ name }) => name === 'grey')?.steps).toEqual(declared)
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { shareColours } from './share-card'

const tokens = readFileSync(new URL('../../../packages/design-system/src/tokens/colour.css', import.meta.url), 'utf8')

/** The relative luminance of WCAG. */
function luminance(colour: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(colour.slice(at, at + 2), 16) / 255

    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

describe('the colours of the share images', () => {
  it('are those of the tokens', () => {
    for (const [name, colour] of Object.entries(shareColours)) {
      if (name !== 'white') {
        expect(tokens, name).toContain(`--hf-colour-${name}: ${colour};`)
      }
    }
  })

  it('give text on white and on sand a contrast of at least 4.5 to 1', () => {
    for (const ground of [shareColours.white, shareColours['grey-50']]) {
      for (const name of ['blue-900', 'grey-600', 'grey-700', 'grey-800'] as const) {
        const ratio = (luminance(ground) + 0.05) / (luminance(shareColours[name]) + 0.05)

        expect(ratio, `${name} on ${ground}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

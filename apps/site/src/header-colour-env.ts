import { readFileSync } from 'node:fs'

import { appearanceHeaderColourOf, headerColourOf } from './header-colour.ts'

/**
 * The colours of the header as the variables that src/colours.ts reads, made from the colour
 * tokens of the design system. next.config.ts puts them into the code and vitest.config.ts into
 * the tests. This file runs where the repository is, never on the server.
 */
export function headerColourEnv() {
  const css = readFileSync(new URL('../../../packages/design-system/src/tokens/colour.css', import.meta.url), 'utf8')
  const { dark, light } = headerColourOf(css)

  return {
    HEADER_COLOUR_ACCEPTANCE: appearanceHeaderColourOf(css, 'acceptance'),
    HEADER_COLOUR_BLACK: appearanceHeaderColourOf(css, 'black'),
    HEADER_COLOUR_DARK: dark,
    HEADER_COLOUR_LIGHT: light,
  }
}

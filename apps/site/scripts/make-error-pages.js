// Makes public/storing.html, the page that the web server shows when the app of the site
// doesn't answer (see src/error-page.ts and docs/acceptatieomgeving.md). It reads the colour
// tokens and the logo of the design system and the script of the theme in public, so the page
// holds no second copy of them that could drift. Run it again when one of them changes, and
// commit the new file: error-page.test.ts fails until you do.
//
//   pnpm --filter site error-pages
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { errorPageOf } from '../src/error-page.ts'

const root = path.resolve(import.meta.dirname, '../../..')
const read = (file) => readFileSync(path.join(root, file), 'utf8')
const file = 'apps/site/public/storing.html'

writeFileSync(
  path.join(root, file),
  errorPageOf({
    colourCss: read('packages/design-system/src/tokens/colour.css'),
    logoSvg: read('packages/design-system/src/assets/logo.svg'),
    themeScript: read('apps/site/public/theme.js'),
  }),
)
console.log(`Wrote ${file}.`)

// Makes public/storing.html, the page that the web server shows when the app of the site
// doesn't answer (see src/error-page.ts and docs/acceptatieomgeving.md), and
// public/offline.html, the page that the service worker shows when there is no answer at all
// (public/sw.js). It reads the colour tokens and the logo of the design system and the script
// of the theme in public, so the pages hold no second copy of them that could drift. It also
// sets the version in sw.js from the content of offline.html, so visitors get the new page. Run
// it again when one of them changes, and commit the new files: error-page.test.ts and
// sw.test.ts fail until you do.
//
//   pnpm --filter site error-pages
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { errorPageOf, offlinePageOf } from '../src/error-page.ts'
import { replaceVersion, versionOf } from '../src/sw-version.ts'

const root = path.resolve(import.meta.dirname, '../../..')
const read = (file) => readFileSync(path.join(root, file), 'utf8')
const write = (file, content) => {
  writeFileSync(path.join(root, file), content)
  console.log(`Wrote ${file}.`)
}
const sources = {
  colourCss: read('packages/design-system/src/tokens/colour.css'),
  logoSvg: read('packages/design-system/src/assets/logo.svg'),
  themeScript: read('apps/site/public/theme.js'),
}
const offline = offlinePageOf(sources)
const worker = 'apps/site/public/sw.js'

write('apps/site/public/storing.html', errorPageOf(sources))
write('apps/site/public/offline.html', offline)
write(worker, replaceVersion(read(worker), versionOf(offline)))

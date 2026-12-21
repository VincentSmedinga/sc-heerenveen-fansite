import type { NextConfig } from 'next'

import { loadEnvConfig } from '@next/env'
import { fileURLToPath } from 'node:url'

import { cacheHeaders } from './src/cache-headers.ts'
import { headerColourEnv } from './src/header-colour-env.ts'

const root = fileURLToPath(new URL('../..', import.meta.url))

// Next.js reads .env files only from this folder. We keep one .env in the root of the
// repository, so load that one too. Without the last argument, Next.js hands back the files it
// already loaded from this folder.
loadEnvConfig(root, process.env['NODE_ENV'] !== 'production', undefined, true)

const config: NextConfig = {
  // `next dev` would write an AGENTS.md here. The rules for agents live in the AGENTS.md in the
  // root.
  agentRules: false,
  // The colour of the header, read from the colour tokens of the design system and put into the
  // code when the site is built, because the server has no such file (see src/colours.ts).
  env: headerColourEnv(),
  // A short cache for the files in public/, which have no hash in their name (see
  // src/cache-headers.ts). Pages and /_next/static keep what Next.js sends.
  headers: cacheHeaders,
  // The build holds only the files the server uses, with a server.js to start it. CI builds it
  // and copies it to the host.
  output: 'standalone',
  // In a workspace the trace of used files must start at the root, or the files of the other
  // packages are left out.
  outputFileTracingRoot: root,
  poweredByHeader: false,
  // All redirects of pages live here, each with its reason. A page that moved forwards for
  // good (308), and the browser keeps the part after the hash through it, so a link to an
  // anchor still arrives. A heading that moves to another page takes its anchor along, and
  // the old path keeps its anchors in src/anchors.ts: the smoke test follows the redirect to
  // find them.
  //
  // The Fankwis ranking per year is gone, so its address forwards to the page of the game for
  // good (#2267).
  //
  // The rules of all games are one page for each game now, with no overview page, so the old
  // address forwards for good to the first game (#2268). A link with an anchor of another game
  // (`#fjouwer`) arrives on the page of Foarsizzing: the server can't see an anchor.
  //
  // The page Updates used to be called Wat is er nieuw, at /wat-is-er-nieuw. Links and feed
  // readers may still use the old addresses, so they forward to the new ones for good (308).
  redirects: () =>
    Promise.resolve([
      { destination: '/fans/fankwis', permanent: true, source: '/fans/fantest/ranglijst' },
      { destination: '/fans/foarsizzing/spelregels', permanent: true, source: '/fans/spelregels' },
      { destination: '/updates', permanent: true, source: '/wat-is-er-nieuw' },
      { destination: '/updates/feed.xml', permanent: true, source: '/wat-is-er-nieuw/feed.xml' },
    ]),
  // The packages in this workspace are TypeScript source.
  transpilePackages: ['@fansite/db', '@fansite/design-system', '@fansite/shared'],
  // `import.meta.glob(..., { query: '?raw' })` gives the text of a Markdown file, put into the
  // code when the site is built. The page Updates reads CHANGELOG.md this way (see
  // src/releases.ts). Vitest knows `?raw` by itself.
  turbopack: { rules: { '*.md': { condition: { query: '?raw' }, type: 'raw' } } },
}

export default config

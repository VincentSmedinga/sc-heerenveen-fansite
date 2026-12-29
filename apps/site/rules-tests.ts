/**
 * The tests in src that read files of the project from disk, such as the sources of the
 * screens or the public folder. `vitest --changed` follows imports, so it doesn't pick them up
 * when such a file changes; `pnpm --filter site test:rules` runs them all. A test in
 * src/rules-tests.test.ts fails when a test that reads files is missing here.
 */
export const rulesTests = [
  'src/ArticleText.test.tsx',
  'src/app/@subnav/spelers/page.test.tsx',
  'src/app/@subnav/wedstrijden/page.test.tsx',
  'src/app/fans/back-links.test.ts',
  'src/app/manifest.test.ts',
  'src/app/sitemap.test.ts',
  'src/app/wedstrijden/season-theme-cards.test.tsx',
  'src/beheer/article-form.test.ts',
  'src/beheer/article-versions.test.ts',
  'src/beheer/audit-log.test.ts',
  'src/beheer/density.test.ts',
  'src/beheer/player-cache-actions.test.ts',
  'src/beheer/routes.test.ts',
  'src/browserslist.test.ts',
  'src/cache-headers.test.ts',
  'src/card-links.test.ts',
  'src/error-page.test.ts',
  'src/fans/routes.test.ts',
  'src/header-colour.test.ts',
  'src/help-routes.test.ts',
  'src/icons.test.ts',
  'src/instrumentation-node.test.ts',
  'src/mail-links.test.ts',
  'src/no-next-link.test.ts',
  'src/no-old-fansite.test.ts',
  'src/player-cache-rules.test.ts',
  'src/player-hints.test.ts',
  'src/public-pages.test.ts',
  'src/rules-tests.test.ts',
  'src/score-order.test.ts',
  'src/search-descriptions.test.ts',
  'src/share-card.test.ts',
  'src/stats-script.test.ts',
  'src/sw.test.ts',
  'src/table-column-order.test.ts',
  'src/theme.test.ts',
]

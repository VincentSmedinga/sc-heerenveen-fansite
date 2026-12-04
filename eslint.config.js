import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import baselineJs from 'eslint-plugin-baseline-js'
import perfectionist from 'eslint-plugin-perfectionist'
import reactHooks from 'eslint-plugin-react-hooks'
import storybook from 'eslint-plugin-storybook'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Code that runs in a visitor's browser: the design system, and the site. Next.js server
// components are included on purpose: until the site has a way to tell client files apart, we
// check too much rather than too little.
const browserFiles = ['packages/design-system/**/*.{ts,tsx}', 'apps/site/src/**/*.{ts,tsx}']
// Code that only runs on the server, during the build or in a test. Add a file here when it
// never reaches the browser.
const notBrowserFiles = [
  '**/*.config.{js,ts}',
  '**/*.test.{ts,tsx}',
  '**/.storybook/main.ts',
  'apps/site/src/{admin,database,env,headlines,instrumentation,instrumentation-node,proxy,sources,sw-version}.ts',
  'apps/site/src/app/robots.ts',
]

export default defineConfig([
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/storybook-static/',
    '**/.next/',
    '**/next-env.d.ts',
    '.claude/worktrees/',
  ]),
  {
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
  },
  {
    extends: [js.configs.recommended, tseslint.configs.recommended, perfectionist.configs['recommended-natural']],
    files: ['**/*.{js,ts,tsx}'],
    languageOptions: {
      globals: globals.browser,
    },
    name: 'fansite/javascript-typescript',
    rules: {
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/consistent-type-imports': 'error',
      eqeqeq: 'error',
    },
  },
  {
    files: [
      '**/*.config.{js,ts}',
      '**/.storybook/main.ts',
      'apps/design-system-mcp/scripts/*.js',
      'apps/site/scripts/*.js',
      'baseline.test.js',
      'scripts/*.js',
    ],
    languageOptions: {
      globals: globals.node,
    },
    name: 'fansite/node',
  },
  {
    // The service worker and the version that switches it off run in the scope of a worker.
    files: ['apps/site/public/sw.js', 'apps/site/src/sw-off.js'],
    languageOptions: {
      globals: globals.serviceworker,
    },
    name: 'fansite/service-worker',
  },
  {
    // Only Baseline widely available features (see packages/design-system/README.md). The
    // type-aware preset also checks methods on objects, such as screen.orientation.lock(), and
    // needs the project's types for that.
    files: browserFiles,
    ignores: notBrowserFiles,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    name: 'fansite/baseline',
    plugins: { 'baseline-js': baselineJs },
    rules: {
      'baseline-js/use-baseline': [
        'error',
        {
          available: 'widely',
          includeJsBuiltins: { preset: 'type-aware' },
          includeWebApis: { preset: 'type-aware' },
        },
      ],
    },
  },
  {
    // The order of the columns is the order of the table, and it reads best grouped by what a
    // column is for.
    files: ['packages/db/src/schema.ts'],
    name: 'fansite/database-schema',
    rules: {
      'perfectionist/sort-objects': 'off',
    },
  },
  {
    // A specifier that climbs two or more folders says nothing about where the file is and
    // breaks when a file moves. In the site, a file in src is reached with the prefix #src,
    // which `imports` in package.json and `paths` in tsconfig.json both define (see
    // docs/beslissingen/site.md). One folder up (../x) and the same folder (./x) stay as they
    // are.
    files: ['apps/site/{e2e,src}/**/*.{ts,tsx}'],
    name: 'fansite/site-import-prefix',
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              message: 'Import a file in src with the prefix #src, such as #src/archive, not with ../../',
              regex: String.raw`^\.\./\.\./`,
            },
          ],
        },
      ],
    },
  },
  {
    // The same for the module in vi.mock and vi.importActual, which the rule above doesn't see.
    // Only tests call them, and the next block leaves tests out, so the two don't override each
    // other.
    files: ['apps/site/src/**/*.test.{ts,tsx}'],
    name: 'fansite/site-import-prefix-mocks',
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          message: 'Name the module with the prefix #src, such as #src/archive, not with ../../',
          selector:
            'CallExpression[callee.object.name="vi"][callee.property.name=/^(?:doMock|importActual|importMock|mock)$/] > Literal.arguments:first-child[value=/^\\.\\.\\/\\.\\.\\//]',
        },
      ],
    },
  },
  {
    // The site's templates hold no HTML, only components from the design system (see
    // docs/beslissingen/site.md). In JSX a lowercase name is an HTML or SVG element, and a
    // capitalised one a component. This covers every component in the site, so a page can't
    // move its HTML into a component of its own.
    files: ['apps/site/src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    name: 'fansite/site-templates',
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          message: 'Use a component from @fansite/design-system instead of an HTML element.',
          selector: 'JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^[a-z]/], JSXNamespacedName',
        },
      ],
    },
  },
  {
    extends: [reactHooks.configs.flat['recommended-latest']],
    files: ['**/*.tsx'],
    name: 'fansite/react',
  },
  storybook.configs['flat/recommended'],
  // Last, so Prettier owns formatting.
  prettier,
  {
    // Prettier wraps code but never comments, so comments stop at 96 characters, the
    // indentation and the comment marker included. After Prettier because
    // eslint-config-prettier turns max-len off; code lines are Prettier's, so they get a limit
    // that only a runaway line reaches.
    files: ['**/*.{js,ts,tsx}'],
    name: 'fansite/comment-width',
    rules: {
      'max-len': ['error', { code: 1000, comments: 96, ignoreUrls: true }],
    },
  },
])

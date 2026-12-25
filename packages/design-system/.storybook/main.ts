import { defineMain } from '@storybook/react-vite/node'

import { addBranchTo } from './branch.ts'
import { addIconsTo } from './icons.ts'
import { addNoindexTo } from './noindex.ts'

export default defineMain({
  addons: [
    // The order of the panels under a story follows this list: Accessibility, Code, HTML.
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
    'storybook-addon-pseudo-states',
    // The HTML panel next to Code and Accessibility. It runs in Storybook only, never in the
    // site.
    '@linus_janns/storybook-addon-html',
    // The MCP server for agents, at /mcp on the dev server. Since Storybook 11 it turns its
    // tools on from the project, so it also offers test-run, because the Vitest addon
    // is there. Agents don't use that tool: `pnpm test:stories` runs the stories and takes the
    // slot of the heavy checks (see vitest.config.ts and AGENTS.md).
    '@storybook/addon-mcp',
  ],
  core: {
    // No telemetry and no 'what's new' notification. The storybook script also skips the
    // version check (--no-version-updates). Storybook 11 still fetches its 'what's new' feed
    // in development; that can't be switched off. The pages themselves only talk to the local
    // server.
    disableTelemetry: true,
    disableWhatsNewNotifications: true,
  },
  docs: {
    defaultName: 'Documentatie',
  },
  features: {
    // The docs toolset of the MCP server reads the component manifest.
    componentsManifest: true,
    // The props in that manifest come from the TypeScript compiler. react-docgen leaves a type
    // like `(typeof headingLevels)[number]` as it is, and react-docgen-typescript drops the
    // props of List and Link. Storybook calls this experimental; the version is pinned, so it
    // only changes with an update.
    experimentalReactComponentMeta: true,
    // The onboarding checklist and guide are in English and not about this project.
    menuOnboardingChecklist: false,
    sidebarOnboardingChecklist: false,
  },
  framework: '@storybook/react-vite',
  // `pnpm review` sets REVIEW_BRANCH for the dev server it starts. The sidebar shows it only
  // there (see branch.ts). Both heads get the icons (see icons.ts) and `noindex` (see
  // noindex.ts). There is deliberately no robots.txt: a Disallow would also keep out the agents
  // and tools that respect it, and the documentation is there for them to read (the links in
  // the repository and the MCP server).
  managerHead: (head, { configType }) =>
    addNoindexTo(addIconsTo(addBranchTo(head ?? '', process.env['REVIEW_BRANCH'], configType ?? 'PRODUCTION'))),
  previewHead: (head) => addNoindexTo(addIconsTo(head ?? '')),
  // The logo in the sidebar is served from here, and the icons of Storybook from the root,
  // where browsers look for /favicon.ico and Safari for /apple-touch-icon.png.
  staticDirs: [
    { from: '../src/assets', to: '/assets' },
    { from: '../src/assets/icons/storybook', to: '/' },
  ],
  stories: ['../src/**/*.mdx', '../src/**/*.stories.tsx'],
  // The order of the sidebar. Inside a group the titles run alphabetically, so a new component
  // doesn't touch this list. Since Storybook 11 it is read here, not from the preview.
  storySorts: [
    {
      method: 'alphabetical',
      order: [
        'Huisstijl',
        'Tokens',
        ['Kleur', 'Typografie', 'Beweging'],
        'Redactie',
        'Gegevens tonen',
        'HTML-elementen',
        ['Koppen', 'Tekst', 'Links', 'Lijsten', 'Citaat', 'Scheidingslijn', 'Figuur', 'Tabel', 'Code', 'Formulier'],
        'Componenten',
        ['Pagina', 'Tekst', 'Formulier', 'Navigatie', 'Weergave'],
        'Patronen',
        'Hulpklassen',
      ],
    },
  ],
  // The build minifies the CSS with lightningcss, for Vite's default target (Chrome 111, Safari
  // 16.4 and so on). That is older than light-dark(), so lightningcss rewrites it to variables
  // that only work on :root, and a story with its own data-theme keeps the light tokens. The
  // first versions with light-dark() (see the decision 'Licht en donker met light-dark()') as
  // target leave it alone. It has to be set here: Storybook's Vite builder takes only
  // `build.target` from vite.config.ts.
  viteFinal: (config) => ({
    ...config,
    build: { ...config.build, cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'] },
  }),
})

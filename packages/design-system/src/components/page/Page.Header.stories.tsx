import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { ExampleBanner, ExampleHeader } from '../../docs/ExamplePage'
import { NavigationBar } from '../navigation/NavigationBar'
import { Text } from '../text/Text'
import { Page } from './Page'

const meta = preview.meta({
  parameters: {
    docs: {
      description: {
        component: [
          'De bovenkant van de pagina: een `header` met het logo als link naar de homepage en de `ThemeButton`.',
          'Je kiest hem voor elke pagina; alles erin krijgt zelf de kleuren die bij de donkere achtergrond horen.',
          'De rij blijft bovenaan staan als de pagina scrolt, in een venster dat daar breed en hoog genoeg voor is; op een breed scherm krimpen het schild en het woordmerk dan.',
          'Zou de rij meer dan een vijfde van de hoogte van het venster bedekken, zoals met sterk vergrote tekst, dan scrolt ze mee weg.',
          'Zonder JavaScript blijft de rij niet staan: daar kan niemand haar hoogte meten.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
      source: {
        code: `<Page.Header>
  <Link href="#home">
    <Logo />
  </Link>
  <ThemeButton label="Donker" />
</Page.Header>`,
        language: 'tsx',
        type: 'code',
      },
    },
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
  title: 'Componenten/Pagina/Page.Header',
})

const render = (_args: unknown, { globals }: { globals: Record<string, unknown> }) => (
  <ExampleBanner dark={globals['theme'] === 'dark'} />
)

export const Default = meta.story({ name: 'Header', render })

export const Acceptance = meta.story({
  name: 'Testomgeving',
  parameters: {
    docs: {
      description: {
        story:
          'Met `appearance="acceptance"` op de `Page` zijn de kop, het hoofdmenu en de balk met subpagina’s rood. Zo zie je in één oogopslag dat je op de testomgeving bent.',
      },
    },
  },
  render: (_args, { globals }) => (
    <Page appearance="acceptance">
      <ExampleHeader dark={globals['theme'] === 'dark'} />
      <NavigationBar
        label="Beheer"
        subitems={[
          { href: '#start', label: 'Start' },
          { href: '#accounts', label: 'Accounts' },
        ]}
      />
    </Page>
  ),
})

/** The black theme: the header and the menu with its bar of sub-pages are black. */
export const Black = meta.story({
  name: 'Zwart thema',
  parameters: {
    docs: {
      description: {
        story:
          'Met `appearance="black"` op de `Page` zijn de kop, het hoofdmenu en de balk met subpagina’s zwart. Kies het alleen voor een periode waarin de site een sober uiterlijk krijgt.',
      },
    },
  },
  render: (_args, { globals }) => (
    <Page appearance="black">
      <ExampleHeader dark={globals['theme'] === 'dark'} />
      <NavigationBar
        label="Beheer"
        subitems={[
          { href: '#start', label: 'Start' },
          { href: '#accounts', label: 'Accounts' },
        ]}
      />
    </Page>
  ),
})

/** A page that is longer than the window, so the row stays at the top while it scrolls. */
export const Stays = meta.story({
  name: 'Blijft staan',
  parameters: {
    docs: {
      description: {
        story:
          'Scrol de pagina: de rij blijft staan en het menu scrollt weg. In een venster waar de rij meer dan een vijfde van de hoogte zou bedekken, en zonder JavaScript, scrolt ze mee.',
      },
    },
  },
  render: (_args, { globals }) => (
    <Page>
      <ExampleBanner dark={globals['theme'] === 'dark'} />
      <Page.Body>
        <Page.Main>
          {Array.from({ length: 40 }, (_unused, index) => (
            <Text key={index}>Alinea {index + 1}: de rij met het logo blijft bovenaan staan.</Text>
          ))}
        </Page.Main>
      </Page.Body>
    </Page>
  ),
})

/** The header at a given width, which is what a phone gets. */
const bannerAt = (width: number) => (
  <div style={{ inlineSize: `${width}px`, maxInlineSize: '100%' }}>
    <ExampleBanner />
  </div>
)

const widthParameters = (width: number) => ({
  docs: {
    description: { story: `De kop op ${width} pixels breed. Het woordmerk breekt alleen tussen twee woorden af.` },
  },
  layout: 'fullscreen' as const,
})

export const Width360 = meta.story({
  name: 'Op 360 pixels',
  parameters: widthParameters(360),
  render: () => bannerAt(360),
})

export const Width390 = meta.story({
  name: 'Op 390 pixels',
  parameters: widthParameters(390),
  render: () => bannerAt(390),
})

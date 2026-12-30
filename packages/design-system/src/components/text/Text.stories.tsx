import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Text, textAppearances, textElements } from './Text'

const meta = preview.meta({
  argTypes: {
    appearance: {
      control: 'radio',
      description: 'De typestijl: Tekst, Inleiding of Meta. Zonder stijl neemt de tekst de stijl van zijn omgeving.',
      options: textAppearances,
    },
    as: {
      control: 'radio',
      description: 'Het element: een alinea of tekst binnen een regel. Een inleiding is altijd een alinea.',
      options: textElements,
    },
  },
  component: Text,
  parameters: {
    docs: {
      description: {
        component: [
          'Lopende tekst in de typestijlen van de site: Tekst voor een alinea, Inleiding voor de eerste alinea onder de paginatitel, en Meta voor het kleine werk eromheen, zoals een datum of een bronnaam. Meta is grijs en heeft gewicht 400: alleen een waarde binnen een metaregel, zoals een tag of de minuut van een doelpunt, heeft het gewicht van een naam.',
          'Een inleiding is alleen voor een `p`.',
          'De klasse `hf-text-remark` naast de typestijl verdeelt de woorden van een opmerking in een kaart over de regels.',
          'Zegt een regel dat gegevens ontbreken of achterlopen, geef hem dan de klasse `hf-text-missing` naast de typestijl.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Tekst/Text',
})

export const Default = meta.story({
  args: { appearance: 'body', as: 'p' },
  name: 'Tekst',
  render: ({ appearance, as, ...args }) =>
    appearance === 'intro' ? (
      <Text {...args} appearance="intro">
        We zetten de koppen van de media over sc Heerenveen op één plek, met een link naar het hele verhaal.
      </Text>
    ) : (
      <Text {...args} {...(appearance && { appearance })} {...(as && { as })}>
        Hier komen de koppen van de media die over de club schrijven. Elke kop is een link naar de journalist zelf.
      </Text>
    ),
})

export const Intro = meta.story({
  name: 'Inleiding',
  parameters: {
    docs: {
      description: {
        story:
          'De inleiding breekt in balans: de woorden zijn over de regels verdeeld, zodat de regels ongeveer even lang zijn. De inhoud staat in een `b`, die niets zegt over betekenis, dus een schermlezer leest hem niet met nadruk.',
      },
    },
  },
  render: () => (
    <Text appearance="intro">
      We zetten de koppen van de media over sc Heerenveen op één plek, met een link naar het hele verhaal. Een tweede
      zin laat zien hoe de inleiding doorloopt op een volgende regel, met een <a href="/bronnen">link</a> erin.
    </Text>
  ),
})

export const Meta = meta.story({
  name: 'Meta in een regel',
  render: () => (
    <Text appearance="meta">
      <Text appearance="meta" as="span">
        vr 16/10
      </Text>{' '}
      · Omrop Fryslân
    </Text>
  ),
})

export const Remark = meta.story({
  name: 'Opmerking in een kaart',
  parameters: {
    docs: {
      description: {
        story:
          'Een opmerking zegt in hele zinnen wat een kaart telt, hoe je de cijfers leest of wat we niet weten. De klasse `hf-text-remark` verdeelt haar woorden over de regels, zodat ze niet op een of twee woorden eindigt. De klasse hoort naast `appearance="meta"`, niet bij een legenda, datum of bron. In de site krijgen de regel over de gegevens onder een kaart en de opmerking in de loopbaan haar vanzelf.',
      },
    },
  },
  render: () => (
    <Text appearance="meta" className="hf-text-remark">
      Het aantal seizoenen waarin de speler in de selectie stond, niet zijn wedstrijden. Een speler die wegging en
      terugkwam, telt elk seizoen één keer.
    </Text>
  ),
})

export const Missing = meta.story({
  name: 'Ontbrekende gegevens',
  parameters: {
    docs: {
      description: {
        story:
          'De klasse `hf-text-missing` geeft een regel het gedempte rood van "Gegevens nog niet beschikbaar" bij een wedstrijd. Gebruik haar naast `appearance="meta"`. De woorden zeggen het zelf; het rood komt erbij.',
      },
    },
  },
  render: () => (
    <Text appearance="meta" className="hf-text-missing">
      Gegevens nog niet bijgewerkt
    </Text>
  ),
})

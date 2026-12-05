import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { Card } from '../card/Card'
import { Text } from '../text/Text'
import { WikipediaCredit } from '../wikipedia-credit/WikipediaCredit'
import { Heading, headingLevels } from './Heading'

const meta = preview.meta({
  argTypes: {
    appearance: {
      control: 'radio',
      description: 'De stijl, als het nummer van de kopstijl. Zonder stijl volgt de kop zijn niveau.',
      options: headingLevels,
    },
    level: {
      control: 'radio',
      description: 'Het niveau in de structuur van de pagina. Verplicht.',
      options: headingLevels,
    },
  },
  component: Heading,
  parameters: {
    // The anchor needs an `id` and an `h2` to `h4`, so it has its own story, not a control.
    controls: { exclude: ['aliases', 'anchor', 'id'] },
    docs: {
      description: {
        component: [
          'Een kop geeft de pagina structuur: wie met een schermlezer door de pagina springt, vindt zijn weg langs de koppen.',
          'Het niveau (`level`) volgt de structuur van de pagina en de stijl (`appearance`) volgt het ontwerp, dus een `h2` kan er uitzien als een kleinere kop.',
          'Een pagina heeft één `h1`, en je slaat geen niveau over.',
          'Met `anchor` is de kop een link naar zichzelf, zodat een bezoeker naar dit deel van de pagina kan linken.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Tekst/Heading',
})

export const Default = meta.story({
  args: { level: 2 },
  name: 'Kop',
  render: (args) => <Heading {...args}>Wedstrijden</Heading>,
})

export const SpaceBelow = meta.story({
  name: 'Ruimte onder een kop',
  parameters: {
    docs: {
      description: {
        story:
          'Onder elke kop staat de grote ruimte, welk niveau of welke stijl de kop ook heeft. Staat de kop als laatste in een kaart, dan komt er geen ruimte onder, want de kaart heeft haar eigen binnenruimte.',
      },
    },
  },
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--hf-space-xl)', maxInlineSize: '24rem' }}>
      <Card aria-labelledby="ruimte-onder-1">
        <Heading id="ruimte-onder-1" level={2}>
          Laatste nieuws
        </Heading>
        <Text>Een kop met tekst eronder.</Text>
        <Heading appearance={4} level={3}>
          Een kop met de stijl van kop 4
        </Heading>
        <Text appearance="meta">Ook deze kop heeft de grote ruimte onder zich.</Text>
      </Card>
      <Card aria-labelledby="ruimte-onder-2">
        <Heading id="ruimte-onder-2" level={2}>
          Een kop als laatste
        </Heading>
      </Card>
    </div>
  ),
})

export const Anchor = meta.story({
  name: 'Met een anker',
  parameters: {
    docs: {
      description: {
        story:
          'Een `h2` en een `h3` met een anker, en daaronder een kop zonder. Met een muis staat de ketting er pas bij hover of focus; op een aanraakscherm altijd.',
      },
    },
  },
  render: () => (
    <Card aria-labelledby="voorbeeld-privacy" as="section">
      <Heading anchor id="voorbeeld-privacy" level={2}>
        Privacy
      </Heading>
      <Text>We tellen bezoekers zonder cookies.</Text>
      <Heading anchor id="voorbeeld-cookies" level={3}>
        Wat je browser bewaart
      </Heading>
      <Text>Niets, behalve je keuze voor licht of donker.</Text>
      <Heading level={3}>Een kop zonder anker</Heading>
    </Card>
  ),
})

export const SmallPrint = meta.story({
  name: 'Met kleine tekst',
  parameters: {
    docs: {
      description: {
        story:
          'Een kop kan klein iets bij zich hebben, zoals het nummer van een versie achter de datum. Zet het in een `Text` met `appearance="meta"` en `as="span"`: een schermlezer leest het mee.',
      },
    },
  },
  render: () => (
    <Heading level={2}>
      21 oktober 2026{' '}
      <Text appearance="meta" as="span">
        versie 0.1.0
      </Text>
    </Heading>
  ),
})

// Put the part after the hash in the address, so the heading is the target of the page, as
// after a click on a link. Storybook does not read that part.
const aimAt = (id: string) => () => {
  window.location.hash = ''
  window.location.hash = id
}

export const Target = meta.story({
  name: 'Het doel van een link',
  parameters: {
    docs: {
      description: {
        story:
          'Wie via een link met `#de-stand` komt, ziet welk deel is bedoeld: een pijl aan de beginkant, in de kleur van de focus. Op de pagina met alle voorbeelden is de markering alleen te zien in de losse story.',
      },
    },
  },
  play: aimAt('de-stand'),
  render: () => (
    <Card as="section">
      <Heading anchor id="de-stand" level={2}>
        De stand
      </Heading>
      <Text>Deze kop is het doel van de link: er staat een pijl aan de beginkant.</Text>
      <Heading anchor id="de-uitslagen" level={2}>
        De uitslagen
      </Heading>
    </Card>
  ),
})

export const Narrow = meta.story({
  name: 'Op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: een woord dat niet op de regel past, breekt af. Is het venster smaller dan 20em, zoals een telefoon met grote tekst, dan met een streepje, waar de browser de taal kent. Een kop in een kaart met een knop voor een afbeelding blijft naast die knop.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const room = canvasElement.querySelector('[data-room]') ?? canvasElement

    await expectInside(room)

    // The heading of the card stays beside the button: no line of it runs under the button.
    const heading = room.querySelector('#smal-doelpuntenmakers')
    const share = room.querySelector('.hf-card-share-button')
    const range = document.createRange()

    range.selectNodeContents(heading ?? room)

    const right = Math.max(...[...range.getClientRects()].map((rect) => rect.right))

    await expect(right).toBeLessThanOrEqual((share?.getBoundingClientRect().left ?? Infinity) + 0.5)
  },
  render: () => (
    <div
      data-room
      style={{
        display: 'grid',
        gap: 'var(--hf-space-xl)',
        gridTemplateColumns: 'minmax(0, 1fr)',
        // The room inside a card on a phone with large text, and the padding of the card.
        inlineSize: `calc(${largeTextRoom} + 2 * var(--hf-space-m))`,
      }}
    >
      <Heading level={1}>Tegenstanders</Heading>
      <Heading level={2}>Alle tegenstanders</Heading>
      <Card
        aria-labelledby="smal-doelpuntenmakers"
        shareable={{ source: <WikipediaCredit compact lead="Gegevens van" /> }}
        surface="soft"
      >
        <Heading id="smal-doelpuntenmakers" level={2}>
          Doelpuntenmakers tegen Testdorp FC
        </Heading>
        <Text>De doelpuntenmakers van alle wedstrijden.</Text>
      </Card>
    </div>
  ),
})

import { expect, waitFor } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { sizes } from '../size'
import { Button, buttonAppearances, buttonIcons, buttonTypes } from './Button'

const meta = preview.meta({
  argTypes: {
    appearance: {
      control: 'radio',
      description: 'De uitvoering van de knop.',
      options: buttonAppearances,
    },
    icon: {
      control: 'radio',
      description: 'Een pictogram vóór de tekst.',
      options: buttonIcons,
    },
    size: {
      control: 'radio',
      description: 'De maat van de knop.',
      options: sizes,
    },
    type: {
      control: 'radio',
      description: 'Wat de knop doet. Verplicht.',
      options: buttonTypes,
    },
    widens: {
      control: 'boolean',
      description: 'Voor een knop die openklapt en de inhoud breder maakt: de pijl wijst opzij.',
    },
  },
  component: Button,
  parameters: {
    docs: {
      description: {
        component: [
          'Een knop laat de bezoeker iets doen, zoals een formulier versturen. De tekst zegt wat de knop doet, ook voor wie alleen de knop hoort.',
          'Kies de gevulde knop voor de hoofdactie, de zachte knop voor wat daarnaast kan, en de rode knop alleen voor wat je weghaalt. Zet niet twee gevulde knoppen naast elkaar.',
          'Zet een knop alleen uit terwijl het formulier wordt verstuurd, of als de reden in zichtbare tekst bij de knop staat. Een uitgezette knop krijgt geen focus, dus verstop de reden niet alleen in een beschrijving van de knop.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Formulier/Button',
})

export const Default = meta.story({
  args: { appearance: 'default', children: 'Versturen', type: 'button' },
  name: 'Knop',
})

export const Soft = meta.story({
  args: { appearance: 'soft', children: 'Laad 5 meer', type: 'button' },
  name: 'Zachte knop',
})

export const Danger = meta.story({
  args: { appearance: 'danger', children: 'Invoer weghalen', type: 'button' },
  name: 'Gevaarlijke knop',
})

export const Disabled = meta.story({
  args: { children: 'Versturen', disabled: true, type: 'button' },
  name: 'Uitgezet',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--hf-space-s)' }}>
      <Button disabled type="button">
        Versturen
      </Button>
      <Button appearance="soft" disabled type="button">
        Laad 5 meer
      </Button>
      <Button appearance="danger" disabled type="button">
        Invoer weghalen
      </Button>
    </div>
  ),
})

export const WithIcon = meta.story({
  args: { type: 'button' },
  name: 'Met pictogram',
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--hf-space-s)' }}>
      <Button appearance="soft" icon="save" type="button">
        Opslaan
      </Button>
      <Button icon="check" type="button">
        Afhandelen
      </Button>
      <Button appearance="danger" icon="trash" type="button">
        Verwijderen
      </Button>
    </div>
  ),
})

export const Small = meta.story({
  args: { children: 'Versturen', size: 'small', type: 'button' },
  name: 'Kleine knop',
})

export const Expands = meta.story({
  args: { appearance: 'soft', type: 'button' },
  name: 'Knop die openklapt',
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--hf-space-s)' }}>
      <Button appearance="soft" aria-expanded={false} type="button">
        Toon meer
      </Button>
      <Button appearance="soft" aria-expanded type="button">
        Toon minder
      </Button>
    </div>
  ),
})

export const Widens = meta.story({
  args: { appearance: 'soft', type: 'button' },
  name: 'Knop die de inhoud breder maakt',
  parameters: {
    docs: {
      description: {
        story:
          'Wordt de inhoud breder in plaats van langer, zoals bij een tabel met meer kolommen, dan wijst de pijl opzij. Loopt de tekst van rechts naar links, dan wijst hij de andere kant op.',
      },
    },
  },
  play: async ({ canvas }) => {
    const turnOf = (button: HTMLElement) => {
      const arrow = button.querySelector('.hf-icon')

      return arrow === null ? '' : getComputedStyle(arrow).transform
    }
    const [more, less, rightMore, rightLess] = canvas.getAllByRole('button')

    // A quarter turn with the clock, and one against it.
    const left = 'matrix(0, 1, -1, 0, 0, 0)'
    const right = 'matrix(0, -1, 1, 0, 0, 0)'

    await waitFor(() => expect(turnOf(more!)).toBe(left))
    await waitFor(() => expect(turnOf(less!)).toBe(right))
    await waitFor(() => expect(turnOf(rightMore!)).toBe(right))
    await waitFor(() => expect(turnOf(rightLess!)).toBe(left))
  },
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--hf-space-s)', justifyItems: 'start' }}>
      {(['ltr', 'rtl'] as const).map((dir) => (
        <div dir={dir} key={dir} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--hf-space-s)' }}>
          <Button appearance="soft" aria-expanded={false} type="button" widens>
            Toon meer
          </Button>
          <Button appearance="soft" aria-expanded type="button" widens>
            Toon minder
          </Button>
        </div>
      ))}
    </div>
  ),
})

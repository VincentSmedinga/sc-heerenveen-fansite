import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Button } from '../button/Button'
import { List } from '../list/List'
import { Disclosure, disclosureAppearances } from './Disclosure'

const meta = preview.meta({
  argTypes: {
    appearance: {
      control: 'inline-radio',
      description: 'Een blok met een rand, of zonder rand voor een knop in een cel of onder een regel.',
      options: disclosureAppearances,
    },
    children: { control: false, description: 'Wat er achter de samenvatting zit.' },
    open: { control: 'boolean', description: 'Of het blok open is.' },
    summary: {
      control: 'text',
      description: 'De regel die het blok opent en sluit. Hij zegt wat erachter zit.',
    },
    value: { control: 'text', description: 'Wat er binnen gekozen is, rechts naast de samenvatting.' },
  },
  component: Disclosure,
  parameters: {
    docs: {
      description: {
        component: [
          'Een blok dat open- en dichtklapt, voor wat de meeste bezoekers niet nodig hebben, zoals een actie die je niet snel doet.',
          'Het is een `details` met een samenvatting, dus het werkt zonder JavaScript en met het toetsenbord.',
          'De samenvatting zegt wat erachter zit.',
          'Op papier staat het blok open, met de samenvatting erboven.',
          'Zonder rand past het als knop in een cel van een tabel of onder een regel tekst.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/Disclosure',
})

const content = (
  <>
    <p>Dit zet wat de redactie invulde terug naar wat er stond voor de eerste invoer.</p>
    <div>
      <Button appearance="danger" type="button">
        Invoer weghalen
      </Button>
    </div>
  </>
)

export const Default = meta.story({
  args: { children: content, summary: 'Invoer weghalen' },
  name: 'Dicht',
})

export const Open = meta.story({
  args: { children: content, open: true, summary: 'Invoer weghalen' },
})

export const WithValue = meta.story({
  args: { children: content, summary: 'Tegenstander', value: 'Ajax' },
  name: 'Met een keuze',
})

export const Plain = meta.story({
  args: {
    appearance: 'plain',
    children: (
      <List lines plain role="list">
        <List.Item>Testclub 2–0</List.Item>
        <List.Item>Demo Boys 3–1</List.Item>
      </List>
    ),
    open: true,
    summary: 'De 2 wedstrijden',
  },
  name: 'Zonder rand',
})

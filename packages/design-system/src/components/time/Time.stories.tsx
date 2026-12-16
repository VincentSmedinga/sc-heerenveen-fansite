import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Text } from '../text/Text'
import { Time } from './Time'

const meta = preview.meta({
  component: Time,
  parameters: {
    docs: {
      description: {
        component: [
          'Een datum of een tijd, zodat een browser of zoekmachine hem ook als datum leest.',
          'Je zet in `dateTime` de waarde voor machines, zoals `2026-10-24`, en als tekst de datum of tijd zoals een lezer hem wil zien.',
          'Staat een korte weekdag direct voor een tijd, zoals "wo 14:05", dan hoort een schermlezer de hele dag.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Tekst/Time',
})

export const Default = meta.story({
  args: { dateTime: '2026-10-24' },
  name: 'Datum',
  render: (args) => (
    <Text>
      We stelden deze verklaring op <Time {...args}>24 oktober 2026</Time>.
    </Text>
  ),
})

export const ShortDay = meta.story({
  args: { dateTime: '2026-10-21T14:05' },
  name: 'Weekdag voor een tijd',
  // A copy of the line gets the day once, as on screen. A screen reader still gets it in full.
  play: async ({ canvasElement }) => {
    const line = canvasElement.querySelector('p')!
    const selection = window.getSelection()!

    selection.selectAllChildren(line)

    await expect(selection.toString()).toBe('Geplaatst wo 14:05.')
    await expect(line.textContent).toBe('Geplaatst wowoensdag 14:05.')

    selection.removeAllRanges()
  },
  render: (args) => (
    <Text>
      Geplaatst <Time {...args}>wo 14:05</Time>.
    </Text>
  ),
  tags: ['!autodocs'],
})

import { expect, userEvent } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Button } from '../button/Button'
import { Card } from '../card/Card'
import { Form } from '../form/Form'
import { RatingScale, type RatingScaleProps } from './RatingScale'

const meta = preview.meta({
  argTypes: {
    error: { description: 'Wat er mis is met het cijfer, en hoe je het goed maakt. Zonder `error` is er geen fout.' },
    half: { description: 'Of "+½" aan staat als de pagina opent. Zonder `half` staat hij uit.' },
    halfName: {
      description: 'De naam waaronder het formulier "+½" verstuurt, met de waarde 1, als hij aan staat.',
    },
    id: {
      description:
        'De `id` van de groep. Het is de `id` van het eerste keuzerondje, zodat een link in een `ErrorSummary` ernaartoe gaat. "+½" krijgt dezelfde `id` met `-half` erachter.',
    },
    legend: {
      description:
        'De naam van wie een cijfer krijgt, zoals een speler. Een schermlezer leest hem voor elk cijfer voor.',
    },
    line: { description: 'Een kleine regel onder de legenda, zoals "Keeper · 90 min". Mag leeg zijn.' },
    name: { description: 'De naam waaronder het formulier het gekozen hele cijfer verstuurt.' },
    required: { description: 'Of er een cijfer gekozen moet zijn. Zonder `required={false}` is dat zo.' },
    value: {
      description:
        'Het hele cijfer dat gekozen is als de pagina opent, van 3 tot 9. Zonder `value` is er niets gekozen.',
    },
  },
  component: RatingScale,
  parameters: {
    docs: {
      description: {
        component: [
          'De cijferschaal waarmee een fan één speler, of de trainer, een cijfer van 3 tot 9½ geeft: zeven knoppen voor de hele cijfers en een knop "+½" die er een half punt bij doet, in één groep onder de naam van de speler. Het cijfer staat ook als getal naast de naam.',
          'Kies hem waar je per persoon een cijfer met halve punten vraagt; een keuzelijst is langzamer, en een schuifbalk heeft geen stand voor "nog geen cijfer" en verschuift bij het scrollen. Hij werkt zonder JavaScript en met het toetsenbord: de pijltjes lopen langs de hele cijfers, Tab gaat naar "+½", en het formulier verstuurt het hele cijfer en het halve punt apart. De pagina geeft de naam, de regel en de foutmelding.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Formulier/RatingScale',
})

// The form would load a page in the frame of the story, so the story keeps the submit.
const inCard = (args: RatingScaleProps) => (
  <Card as="div" surface="soft">
    <Form action="/cijfers" method="post" onSubmit={(event) => event.preventDefault()}>
      <RatingScale {...args} />
      <Button type="submit">Cijfers opslaan</Button>
    </Form>
  </Card>
)

const player = { halfName: 'half-1', id: 'cijfer-1', legend: 'Testspeler A', line: 'Keeper · 90 min', name: 'cijfer-1' }

export const Default = meta.story({
  args: player,
  name: 'Leeg',
  render: inCard,
})

export const Chosen = meta.story({
  args: { ...player, half: true, value: 7 },
  name: 'Gekozen, met +½',
  render: inCard,
})

export const WithError = meta.story({
  args: { ...player, error: 'Geef Testspeler A een cijfer.' },
  name: 'Met fout',
  render: inCard,
})

export const HalfAlone = meta.story({
  args: {
    ...player,
    error: 'Kies ook een heel cijfer voor Testspeler A. Alleen +½ is geen cijfer.',
    half: true,
  },
  name: 'Alleen +½, met fout',
  render: inCard,
})

export const OneRow = meta.story({
  args: { ...player, value: 8 },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: '60rem', maxInlineSize: '100%' }}>
        <Story />
      </div>
    ),
  ],
  name: 'Eén rij',
  // A Form is never wider than a form is, so the card holds the group itself.
  render: (args) => (
    <Card as="div" surface="soft">
      <RatingScale {...args} />
    </Card>
  ),
})

export const WithTheKeyboard = meta.story({
  args: { halfName: 'half-2', id: 'cijfer-2', legend: 'Testspeler B', name: 'cijfer-2' },
  name: 'Met het toetsenbord',
  play: async ({ canvas }) => {
    await userEvent.tab()
    await expect(canvas.getByRole('radio', { name: '3' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('radio', { name: '4' })).toBeChecked()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(canvas.getByRole('radio', { name: '3' })).toBeChecked()
    await expect(canvas.getByRole('radio', { name: '4' })).not.toBeChecked()
    await userEvent.tab()
    await expect(canvas.getByRole('checkbox', { name: '+½ voor Testspeler B' })).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(canvas.getByRole('checkbox', { name: '+½ voor Testspeler B' })).toBeChecked()
  },
  render: inCard,
})

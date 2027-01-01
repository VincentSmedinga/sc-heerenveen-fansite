import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Button } from '../button/Button'
import { Card } from '../card/Card'
import { Field } from '../field/Field'
import { Heading } from '../heading/Heading'
import { Input } from '../input/Input'
import { Link } from '../link/Link'
import { Form } from './Form'

const meta = preview.meta({
  argTypes: {
    inline: {
      control: 'boolean',
      description: 'De velden en de knop op één regel, zoals een zoekveld met zijn knop.',
    },
    noValidate: {
      control: 'boolean',
      description: 'Zet de controle van de browser uit. Standaard aan, omdat de site de fouten zelf toont.',
    },
  },
  component: Form,
  parameters: {
    docs: {
      description: {
        component: [
          'Een formulier laat de bezoeker iets invullen en versturen. Het bevat velden (`Field`), een `Honeypot` tegen spam en een `Button`.',
          'Een `ErrorSummary` hoort boven het formulier, buiten het `Form`. De browser controleert het formulier niet zelf: de site toont de fouten in onze woorden.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Formulier/Form',
})

export const Default = meta.story({
  name: 'Formulier',
  render: (args) => (
    <Form {...args} onSubmit={(event) => event.preventDefault()}>
      <Field id="naam" label="Naam">
        <Input autoComplete="name" name="naam" />
      </Field>
      <Button type="submit">Versturen</Button>
    </Form>
  ),
})

export const Cards = meta.story({
  name: 'Kaarten',
  render: () => (
    <Form onSubmit={(event) => event.preventDefault()}>
      <Card aria-labelledby="kaart-a">
        <Heading id="kaart-a" level={2}>
          Aftrap
        </Heading>
        <Field id="datum" label="Datum">
          <Input name="datum" />
        </Field>
      </Card>
      <Card aria-labelledby="kaart-b">
        <Heading id="kaart-b" level={2}>
          Uitslag
        </Heading>
        <Field id="stand" label="Stand">
          <Input name="stand" />
        </Field>
      </Card>
    </Form>
  ),
})

export const Actions = meta.story({
  name: 'Knop met een link ernaast',
  render: () => (
    <Form onSubmit={(event) => event.preventDefault()}>
      <Field id="e-mailadres" label="E-mailadres">
        <Input autoComplete="email" name="e-mailadres" type="email" />
      </Field>
      <Form.Actions>
        <Button type="submit">Stuur me een link</Button>
        <Link href="#aanmelden">Maak een account</Link>
      </Form.Actions>
    </Form>
  ),
})

export const Buttons = meta.story({
  name: 'Meer knoppen',
  render: () => (
    <Form onSubmit={(event) => event.preventDefault()}>
      <Form.Buttons>
        {['Doelman', 'Verdediger', 'Middenvelder', 'Aanvaller'].map((line) => (
          <Button aria-label={`${line} voor Jan Voorbeeld`} key={line} type="submit">
            {line}
          </Button>
        ))}
        <Button appearance="soft" aria-label="Sla over: Jan Voorbeeld" type="button">
          Sla over
        </Button>
      </Form.Buttons>
    </Form>
  ),
})

export const OneLine = meta.story({
  name: 'Op één regel',
  render: () => (
    <Form inline onSubmit={(event) => event.preventDefault()}>
      <Field id="zoek" label="Zoeken" required={false}>
        <Input name="q" type="search" />
      </Field>
      <Button type="submit">Zoeken</Button>
    </Form>
  ),
})

export const Group = meta.story({
  name: 'Delen met een eigen naam',
  parameters: {
    docs: {
      description: {
        story:
          '`Form.Group` houdt bij elkaar wat bij één ding hoort, zoals een wedstrijd van meerdere, met meer wit tot het volgende deel en tot de knop.',
      },
    },
  },
  render: () => (
    <Form onSubmit={(event) => event.preventDefault()}>
      {['Testclub', 'Proefstad'].map((club) => (
        <Form.Group aria-labelledby={`deel-${club}`} key={club} role="group">
          <Heading id={`deel-${club}`} level={3}>
            {club}
          </Heading>
          <Field id={`deel-veld-${club}`} label={`Doelpunten tegen ${club}`}>
            <Input inputMode="numeric" name={club} width="narrow" />
          </Field>
        </Form.Group>
      ))}
      <Button type="submit">Opslaan</Button>
    </Form>
  ),
})

export const Row = meta.story({
  name: 'Velden naast elkaar',
  parameters: {
    docs: {
      description: {
        story: '`Form.Row` zet korte velden van één onderwerp naast elkaar, zolang ze passen.',
      },
    },
  },
  render: () => (
    <Form onSubmit={(event) => event.preventDefault()}>
      <Form.Row>
        <Field id="rij-bron" label="Bron">
          <Input name="bron" />
        </Field>
        <Field id="rij-minuut" label="Minuut">
          <Input inputMode="numeric" name="minuut" width="narrow" />
        </Field>
      </Form.Row>
    </Form>
  ),
})

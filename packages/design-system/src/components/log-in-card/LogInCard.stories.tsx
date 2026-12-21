import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Button } from '../button/Button'
import { Card } from '../card/Card'
import { Field } from '../field/Field'
import { Form } from '../form/Form'
import { Heading } from '../heading/Heading'
import { Input } from '../input/Input'
import { Link } from '../link/Link'
import { Text } from '../text/Text'
import { LogInCard } from './LogInCard'

const meta = preview.meta({
  argTypes: {
    children: { control: false, description: 'Het formulier: een Form met het veld en een Form.Actions.' },
    id: { control: 'text', description: 'Het id van de kaart. Een pagina met twee kaarten geeft elk een eigen id.' },
    level: {
      control: 'inline-radio',
      description: 'Het niveau van de kop, een onder de kop erboven.',
      options: [2, 3, 4],
    },
    message: { control: 'text', description: 'Waar inloggen hier voor is, in één zin.' },
  },
  component: LogInCard,
  parameters: {
    docs: {
      description: {
        component: [
          'De kaart om in te loggen is er op elke plek waar een bezoeker nog moet inloggen om mee te doen: los op een pagina, en in de kaart van een spel. Het is overal dezelfde kaart, in Sand.',
          'De knop is zo breed als de kaart waar die smal is, en daarna zo breed als zijn tekst. Dat volgt de breedte van de kaart zelf, niet van het scherm.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/LogInCard',
})

const form = (
  <Form>
    <Field id="e-mail" label="E-mailadres">
      <Input autoComplete="email" name="e-mail" type="email" />
    </Field>
    <Form.Actions>
      <Button icon="envelope" type="submit">
        Stuur me een link
      </Button>
      <Link href="#aanmelden" icon="person-plus">
        Maak een account
      </Link>
    </Form.Actions>
  </Form>
)

export const Default = meta.story({
  args: {
    children: form,
    message: 'Log in om mee te doen. We mailen je een link en een code. Je hebt geen wachtwoord nodig.',
  },
  name: 'Los op een pagina',
})

export const InsideCard = meta.story({
  name: 'In een andere kaart',
  render: () => (
    <Card game="prognose">
      <Heading level={2}>Voorspel de volgende wedstrijd</Heading>
      <Text>sc Heerenveen – Testclub</Text>
      <LogInCard level={3} message="Log in om te voorspellen. We mailen je een link en een code.">
        {form}
      </LogInCard>
    </Card>
  ),
})

export const InsideCardDark = meta.story({
  globals: { theme: 'dark' },
  name: 'In een andere kaart, donker',
  render: () => (
    <Card game="prognose">
      <Heading level={2}>Voorspel de volgende wedstrijd</Heading>
      <Text>sc Heerenveen – Testclub</Text>
      <LogInCard level={3} message="Log in om te voorspellen. We mailen je een link en een code.">
        {form}
      </LogInCard>
    </Card>
  ),
})

export const Narrow = meta.story({
  name: 'In een smalle plek',
  render: () => (
    <div style={{ maxWidth: '22rem' }}>
      <LogInCard message="Log in om mee te doen. We mailen je een link en een code.">{form}</LogInCard>
    </div>
  ),
})

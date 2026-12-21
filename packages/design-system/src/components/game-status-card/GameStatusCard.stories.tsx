import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Strong } from '../strong/Strong'
import { Text } from '../text/Text'
import { GameStatusCard } from './GameStatusCard'

const meta = preview.meta({
  args: {
    action: { href: '/fans/foarsizzing', label: 'Voorspel', type: 'button' as const },
    children: (
      <>
        <Text>
          <Strong>sc Heerenveen – FC Twente</Strong>
        </Text>
        <Text appearance="meta">Kan tot zaterdag 16:45.</Text>
      </>
    ),
    game: 'prognose' as const,
    heading: 'Foarsizzing',
    lastRound: { place: '3e in de stand', points: '+25' },
    tag: { text: 'Nog te doen', tone: 'todo' as const },
  },
  argTypes: {
    action: { description: 'De knop voor wat nog te doen is, of de link naar de pagina van het spel.' },
    children: { control: false, description: 'Wat er te doen is, of wat de fan deed.' },
    game: { description: 'Het spel, dat de kaart zijn watermerk geeft.' },
    heading: { description: 'De naam van het spel.' },
    lastRound: { description: 'De punten van de vorige ronde en de plek in de stand.' },
    tag: { description: 'Hoe het spel staat, in woorden, rechtsboven.' },
  },
  component: GameStatusCard,
  parameters: {
    docs: {
      description: {
        component:
          'De kaart van een spel op de pagina Fans. Voor wie is ingelogd zegt hij hoe het spel staat, wat je moet doen of wat je deed, en wat de vorige ronde opleverde. Voor een bezoeker is het een kaart zonder Tag die zegt wat het spel is. De kaarten van een rij zijn even hoog.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/GameStatusCard',
})

export const Default = meta.story({ name: 'Nog te doen' })

export const Open = meta.story({
  args: {
    action: { href: '/fans/fjouwer', label: 'Wijzig je vier', type: 'link' as const },
    children: <Text>Jouw vier: Wiersma, Dijkstra, Van der Velde, Oyen.</Text>,
    game: 'fjouwer' as const,
    heading: 'Fjouwer',
    lastRound: { place: '2e in de stand', points: '+40' },
    tag: { text: 'Open tot zaterdag 16:45', tone: 'open' as const },
  },
  name: 'Open, al gedaan',
})

export const Done = meta.story({
  args: {
    action: { href: '/fans/utblinker', label: 'Wijzig je cijfers tot donderdag 20:00', type: 'link' as const },
    children: <Text>Je gaf 15 cijfers. Je hoogste: Dylan Vente 8½.</Text>,
    game: 'uitblinker' as const,
    heading: 'Útblinker',
    tag: { text: 'Klaar', tone: 'neutral' as const },
  },
  name: 'Klaar',
})

export const Closed = meta.story({
  args: {
    action: { href: '/fans/fankwis', label: 'Naar Fankwis', type: 'link' as const },
    children: <Text>Er is nu geen Fankwis. De quizzen van toen kun je naspelen.</Text>,
    game: 'fantest' as const,
    heading: 'Fankwis',
    tag: { text: 'Gesloten', tone: 'closed' as const },
  },
  name: 'Gesloten',
})

export const Visitor = meta.story({
  args: {
    action: { href: '/fans/foarsizzing', label: 'Naar Foarsizzing', type: 'link' as const },
    children: <Text>Voorspel de rust- en eindstand van de volgende wedstrijd.</Text>,
    game: 'prognose' as const,
    heading: 'Foarsizzing',
  },
  name: 'Bezoeker zonder login',
})

export const Tribune = meta.story({
  args: {
    action: {
      appearance: 'soft' as const,
      href: '/fans/fan-e-tribune',
      label: 'Schrijf een verhaal',
      type: 'button' as const,
    },
    children: <Text>Je hebt 2 verhalen op de site. 1 wacht op de redactie.</Text>,
    game: 'tribune' as const,
    heading: 'Fan ’e tribune',
    more: { href: '/fans/fan-e-tribune', label: 'Je verhalen' },
  },
  name: 'Fan ’e tribune, met een tweede link',
})

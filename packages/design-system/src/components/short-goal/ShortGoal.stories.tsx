import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { MatchIcon } from '../match-icon/MatchIcon'
import { ShortGoal } from './ShortGoal'

const meta = preview.meta({
  args: { home: true, minute: 59, penalty: false, score: { away: 1, home: 2 } },
  argTypes: {
    home: { description: 'Of sc Heerenveen thuis speelde: dat zegt welke kant van de stand van ons is.' },
    lead: { control: false, description: 'Wat ervoor staat, zoals een pictogram: dat blijft bij het eerste deel.' },
    minute: { description: 'De minuut op de klok. Zonder minuut staat die er niet.' },
    penalty: { description: 'Of het een strafschop was. Zet dan onder de lijst wat "str." is.' },
    score: { description: 'De stand na het doelpunt, de thuisclub eerst. Alleen als hij zeker is.' },
    stoppageMinutes: { description: 'De minuten blessuretijd na de minuut.' },
  },
  component: ShortGoal,
  parameters: {
    docs: {
      description: {
        component: [
          'Eén doelpunt in een kort stukje van een regel, zoals "59’ 2–1": de minuut, de stand erna en "str." bij een strafschop. Kies dit voor elk doelpunt in een lijst met wedstrijden, zodat het overal hetzelfde leest.',
          'De stand is gewone tekst: de kleur en het vette horen bij de uitslag van de wedstrijd. Een schermlezer hoort het doelpunt in woorden, met hoe sc Heerenveen ervoor staat.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/ShortGoal',
})

export const Default = meta.story({ name: 'Minuut en stand' })

export const Penalty = meta.story({
  args: { minute: 45, penalty: true, score: undefined, stoppageMinutes: 2 },
  name: 'Een strafschop in blessuretijd, zonder zekere stand',
})

export const WithLead = meta.story({
  args: { lead: <MatchIcon name="goal" /> },
  name: 'Met het balletje ervoor',
})

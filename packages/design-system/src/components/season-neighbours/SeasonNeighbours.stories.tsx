import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { SeasonNeighbours } from './SeasonNeighbours'

const meta = preview.meta({
  argTypes: {
    allHref: { description: 'Het adres van de pagina met alle seizoenen.' },
    next: { description: 'Het seizoen erna. Laat hem weg bij het laatste seizoen.' },
    previous: { description: 'Het seizoen ervoor. Laat hem weg bij het eerste seizoen.' },
  },
  component: SeasonNeighbours,
  parameters: {
    docs: {
      description: {
        component: [
          'De links naar het vorige en het volgende seizoen, met "Alle seizoenen" ertussen, onderaan de pagina van een seizoen.',
          'Kies hem als een fan van seizoen naar seizoen bladert; voor de wedstrijd ervoor en erna is er `MatchNeighbours`.',
          'Weten we niet hoe ver we kwamen, dan staat alleen het seizoen er.',
          'Hij is gebouwd uit `Card` en `Link`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/SeasonNeighbours',
})

const allHref = '#alle-seizoenen'
const previous = { href: '#vorig-seizoen', season: '2004/05', stage: 'Achtste finale' }
const next = { href: '#volgend-seizoen', season: '2006/07', stage: 'Tweede ronde' }

export const Default = meta.story({
  args: { allHref, next, previous },
  name: 'Vorig en volgend seizoen',
})

export const FirstSeason = meta.story({
  args: { allHref, next },
  name: 'Het eerste seizoen: alleen het volgende',
})

export const LastSeason = meta.story({
  args: { allHref, previous },
  name: 'Het laatste seizoen: alleen het vorige',
})

export const WithoutStage = meta.story({
  args: {
    allHref,
    next: { href: next.href, season: next.season },
    previous: { href: previous.href, season: previous.season },
  },
  name: 'Zonder hoe ver we kwamen',
})

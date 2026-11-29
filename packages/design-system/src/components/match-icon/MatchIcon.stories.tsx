import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { tableColumns } from '../table-columns'
import { MatchIcon, type MatchIconName, matchIconNames, matchIconSizes } from './MatchIcon'

const meta = preview.meta({
  argTypes: {
    label: {
      description:
        'Een naam voor het pictogram, zoals "Gele kaart". Laat hem weg als de pagina het woord naast het pictogram zet: het pictogram is dan verborgen voor schermlezers.',
    },
    name: { control: 'select', description: 'Welk pictogram.', options: matchIconNames },
    size: {
      control: 'radio',
      description: 'De maat bij gewone tekst, of een grotere.',
      options: matchIconSizes,
    },
  },
  component: MatchIcon,
  parameters: {
    docs: {
      description: {
        component: [
          'Het pictogram van een gebeurtenis in een wedstrijd of van een kolom van een tabel, met één tekening voor elke betekenis.',
          'De gele en de rode kaart verschillen alleen in kleur, dus daar is het woord nodig.',
          'Het onderdeel kent zelf geen woorden: zet het woord erbij, of geef een `label` waar geen tekst naast staat.',
          'De kolommen van de tabellen en hun woorden staan in `tableColumns`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/Wedstrijdpictogram',
})

// The words of the events. A column that is not an event has its word in `tableColumns`.
const eventWords: Partial<Record<MatchIconName, string>> = {
  goal: 'doelpunt',
  in: 'erin',
  out: 'eruit',
  ownGoal: 'eigen doelpunt',
  penaltyMissed: 'gemiste of gestopte strafschop',
  redCard: 'rode kaart',
  substitution: 'wissel',
  yellowCard: 'gele kaart',
  yellowRedCard: 'geel-rode kaart',
}

const word = (icon: MatchIconName) =>
  eventWords[icon] ?? Object.values(tableColumns).find((column) => column.icon === icon)?.name

export const Default = meta.story({
  args: { name: 'yellowCard', size: 'text' },
  name: 'Eén pictogram',
  render: (args) => (
    <p>
      <MatchIcon {...args} /> {word(args.name)}
    </p>
  ),
})

export const AllIcons = meta.story({
  name: 'Alle pictogrammen naast hun woord',
  render: () => (
    <ul style={{ display: 'grid', gap: '0.75rem', listStyle: 'none', margin: 0, padding: 0 }}>
      {matchIconNames.map((icon) => (
        <li key={icon}>
          <MatchIcon name={icon} /> {word(icon)}
        </li>
      ))}
    </ul>
  ),
})

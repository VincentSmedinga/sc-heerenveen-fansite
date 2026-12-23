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
          'De gele en de rode kaart verschillen alleen in kleur, en ook in helderheid minstens 3:1, in licht en donker.',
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

// The icon for the total of the goals and the assists, at the sizes of a table header and a
// legend: it has to read at 16 pixels, where only its rim and its pentagon show on the ball.
export const GoalInvolvement = meta.story({
  name: 'Doelpunten en assists samen, van groot naar 16 pixels',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="goalInvolvement" />
        </span>
      ))}
    </p>
  ),
})

export const GoalInvolvementDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Doelpunten en assists samen, donker',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="goalInvolvement" />
        </span>
      ))}
    </p>
  ),
})

// The icon for the minutes per goal, at the sizes of a table header and a legend: the ball is
// cut into the clock, and has to read at 16 pixels.
export const MinutesPerGoal = meta.story({
  name: 'Minuten per doelpunt, van groot naar 16 pixels',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="minutesPerGoal" />
        </span>
      ))}
    </p>
  ),
})

export const MinutesPerGoalDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Minuten per doelpunt, donker',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="minutesPerGoal" />
        </span>
      ))}
    </p>
  ),
})

export const PlayingTimeShare = meta.story({
  name: 'Aandeel speeltijd, van groot naar 16 pixels',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="playingTimeShare" />
        </span>
      ))}
    </p>
  ),
})

export const PlayingTimeShareDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Aandeel speeltijd, donker',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="playingTimeShare" />
        </span>
      ))}
    </p>
  ),
})

export const WholeMatches = meta.story({
  name: 'Volle wedstrijden, van groot naar 16 pixels',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="wholeMatches" />
        </span>
      ))}
    </p>
  ),
})

export const WholeMatchesDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Volle wedstrijden, donker',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="wholeMatches" />
        </span>
      ))}
    </p>
  ),
})

export const SubstituteGoals = meta.story({
  name: 'Doelpunten als invaller, van groot naar 16 pixels',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="substituteGoals" />
        </span>
      ))}
    </p>
  ),
})

export const SubstituteGoalsDark = meta.story({
  globals: { theme: 'dark' },
  name: 'Doelpunten als invaller, donker',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', gap: '1.5rem' }}>
      {['5.5rem', '2rem', '1.5rem', '1rem'].map((size) => (
        <span key={size} style={{ fontSize: size }}>
          <MatchIcon name="substituteGoals" />
        </span>
      ))}
    </p>
  ),
})

// The goals of a substitute and the goals for side by side: they differ by an arrow and a plus.
export const SubstituteGoalsNextToGoalsFor = meta.story({
  name: 'Doelpunten als invaller naast doelpunten, 16 pixels',
  render: () => (
    <p style={{ alignItems: 'baseline', display: 'flex', fontSize: '1rem', gap: '1.5rem' }}>
      <MatchIcon name="goalsFor" />
      <MatchIcon name="substituteGoals" />
    </p>
  ),
})

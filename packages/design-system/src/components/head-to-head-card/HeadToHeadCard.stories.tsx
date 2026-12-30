import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { HeadToHeadCard } from './HeadToHeadCard'

const meta = preview.meta({
  args: {
    club: 'Testclub',
    clubHref: '#testclub',
    meta: 'Alle wedstrijden sinds 1990/91, tot en met deze.',
    sentence: 'Onze 3e zege op Testclub in 7 duels.',
    tally: { drawn: 2, lost: 2, won: 3 },
  },
  argTypes: {
    club: { description: 'De naam van de club, zoals de pagina hem schrijft.' },
    clubHref: { description: 'De pagina van de club. Zonder adres is er geen link.' },
    extra: { description: 'Hoogstens één extra zin, als iets opvalt. Hij volgt op de vette zin.' },
    meta: { description: 'Zegt wat er is geteld, in de regel onder aan de kaart.' },
    note: { description: 'Een zin erachter in dezelfde regel, als er wedstrijden ontbreken.' },
    sentence: { description: 'De vette zin, over de uitslag of over de duels tot nu toe.' },
    tally: { description: 'Gewonnen, gelijk en verloren. Zonder deze is er geen balk.' },
  },
  component: HeadToHeadCard,
  parameters: {
    docs: {
      description: {
        component:
          'De kaart Onderling plaatst een wedstrijd tussen al onze duels met die club: de balk met de aantallen, dezelfde aantallen in woorden, één zin en een link naar de pagina van de club. Kies hem bij een wedstrijd; de pagina van een club zelf toont de cijfers uitgebreid.',
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/HeadToHeadCard',
})

export const Win = meta.story({ name: 'Winst' })

export const Draw = meta.story({
  args: {
    sentence: 'Ons 14e gelijkspel met Testclub in 38 duels.',
    tally: { drawn: 14, lost: 13, won: 11 },
  },
  name: 'Gelijkspel',
})

export const Loss = meta.story({
  args: {
    sentence: 'Onze 57e nederlaag tegen Testclub in 81 duels.',
    tally: { drawn: 13, lost: 57, won: 11 },
  },
  name: 'Verlies',
})

export const FirstMeeting = meta.story({
  args: {
    meta: undefined,
    sentence: 'De eerste keer sinds 1990 dat we tegen Testclub speelden.',
    tally: undefined,
  },
  name: 'Eerste duel',
})

export const ExtraLine = meta.story({
  args: { extra: 'Na 5 duels zonder zege weer gewonnen.' },
  name: 'Met extra zin',
})

export const MissingSeason = meta.story({
  args: { note: 'Van 1991/92 missen we wedstrijden.' },
  name: 'Met de regel over 1991/92',
})

export const Upcoming = meta.story({
  args: {
    extra: 'Al 6 duels ongeslagen.',
    meta: 'Alle wedstrijden sinds 1990/91. Thuis: 8 zeges in 38 duels.',
    sentence: 'Tot nu toe 11 zeges op Testclub in 81 duels.',
    tally: { drawn: 13, lost: 57, won: 11 },
  },
  name: 'Komende wedstrijd',
})

export const NeverPlayed = meta.story({
  args: {
    clubHref: undefined,
    meta: undefined,
    sentence: 'Sinds 1990 speelden we niet eerder tegen Testclub.',
    tally: undefined,
  },
  name: 'Nooit eerder gespeeld',
})

export const WithoutResult = meta.story({
  args: { meta: undefined, sentence: undefined, tally: undefined },
  name: 'Zonder uitslag',
})

export const LongName = meta.story({
  args: {
    club: 'Sportvereniging Voorbeeldhuizen-Oosterwolde',
    sentence: 'Onze eerste zege op Sportvereniging Voorbeeldhuizen-Oosterwolde in 2 duels.',
    tally: { drawn: 0, lost: 1, won: 1 },
  },
  name: 'Lange clubnaam',
  render: (args) => (
    <div style={{ maxInlineSize: '18rem' }}>
      <HeadToHeadCard {...args} />
    </div>
  ),
})

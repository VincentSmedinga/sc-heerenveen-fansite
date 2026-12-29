import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { CardLink } from '../card-link/CardLink'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { List } from '../list/List'
import { Text } from '../text/Text'
import { StoryQuote } from './StoryQuote'

const meta = preview.meta({
  argTypes: {
    children: { description: 'Het stukje zoals de fan het schreef, als platte tekst.' },
    source: { description: 'Wat eronder staat, zoals de schermnaam en de datum.' },
  },
  component: StoryQuote,
  parameters: {
    docs: {
      description: {
        component: [
          'Een stukje van een fan uit Fan ’e tribune, als citaat met een streep opzij.',
          'Kies dit voor een tekst die een fan op de site zelf schreef; een bericht van het forum is een `ForumQuote`, met een link naar de bron.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/StoryQuote',
})

// The story and the name are made up.
export const Default = meta.story({
  args: {
    children: 'Die goal vlak voor tijd stonden we op de terugweg nog na te zingen.',
    source: 'Testfan · 1 november 2026',
  },
  name: 'Stukje',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <StoryQuote {...args} />
    </div>
  ),
})

export const WithoutSource = meta.story({
  args: { children: 'Die goal vlak voor tijd stonden we op de terugweg nog na te zingen.' },
  name: 'Zonder regel eronder',
  render: Default.input.render,
})

// The card Fan ’e tribune with its stories, as the site puts it together. Every name and story
// is made up.
const tribune = () => (
  <Card aria-labelledby="tribune-met-stukjes" game="tribune">
    <Heading id="tribune-met-stukjes" level={2}>
      Fan ’e tribune
    </Heading>
    <List across="three" loose plain role="list">
      <List.Item>
        <StoryQuote source="Testfan · 3 mei 2026">
          Die avond stond ik achter het doel. Na de gelijkmaker zong het hele vak.
        </StoryQuote>
      </List.Item>
      <List.Item>
        <StoryQuote source="Proeffan · 2 mei 2026">
          Mijn eerste wedstrijd met mijn dochter. Ze praat er nog over.
        </StoryQuote>
      </List.Item>
      <List.Item>
        <StoryQuote source="Testtribune · 1 mei 2026">Het regende de hele avond en niemand ging eerder weg.</StoryQuote>
      </List.Item>
    </List>
    <Card.Row>
      <CardLink href="#schrijf">Schrijf zelf een stukje</CardLink>
      <Text appearance="meta">
        Wil je een stukje laten weghalen? <Link href="#weghalen">Laat het ons weten</Link>.
      </Text>
    </Card.Row>
  </Card>
)

export const OnCardWide = meta.story({
  args: { children: '' },
  name: 'Fan ’e tribune, brede kaart',
  render: tribune,
})

export const OnCardNarrow = meta.story({
  args: { children: '' },
  name: 'Fan ’e tribune, smalle kaart',
  render: () => <div style={{ maxInlineSize: '20rem' }}>{tribune()}</div>,
})

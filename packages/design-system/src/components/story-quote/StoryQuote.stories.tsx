import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { StoryQuote } from './StoryQuote'

const meta = preview.meta({
  argTypes: {
    children: { description: 'Het verhaal zoals de fan het schreef, als platte tekst.' },
    source: { description: 'Wat eronder staat, zoals de schermnaam en de datum.' },
  },
  component: StoryQuote,
  parameters: {
    docs: {
      description: {
        component: [
          'Een verhaal van een fan uit Fan ’e tribune, als citaat met een streep opzij.',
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
  name: 'Verhaal',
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

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Disclosure } from '../disclosure/Disclosure'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { List } from '../list/List'
import { Strong } from '../strong/Strong'
import { Tag } from '../tag/Tag'
import { Text } from '../text/Text'
import { StreakTable, type StreakTableRow } from './StreakTable'

const meta = preview.meta({
  argTypes: {
    caption: { control: 'text', description: 'Het bijschrift van de tabel, alleen voor een schermlezer.' },
    columns: { control: false, description: 'De namen van de twee kolommen, alleen voor een schermlezer.' },
    rows: {
      control: false,
      description:
        'De rijen in de volgorde van de pagina: het getal, de rijkop, een label, een grijze regel en wat eronder staat.',
    },
  },
  component: StreakTable,
  parameters: {
    docs: {
      description: {
        component: [
          'Een tabel met reeksen, zoals de langste reeksen overwinningen op rij: voorop het getal, en daarna de periode als kop van de rij.',
          'Onder de periode staan een grijze regel en vrije inhoud, zoals een `Disclosure` zonder rand met de wedstrijden.',
          'Kies hem als het getal voorop moet en de koppen van de kolommen niets toevoegen; een schermlezer hoort ze wel.',
          'De volgorde komt van de pagina: de tabel sorteert niet.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Weergave/StreakTable',
})

// Made-up matches of a series of three wins, the oldest first.
const matches = [
  ['Testclub', '3–0', 'za 19 sep 2026 · Eredivisie, speelronde 6 · thuis'],
  ['Demo Boys', '2–1', 'zo 27 sep 2026 · Eredivisie, speelronde 7 · uit'],
  ['FC Voorbeeld', '4–1', 'wo 30 sep 2026 · KNVB Beker, eerste ronde · uit'],
] as const

const button = (count: number, header: string, open = false) => (
  <Disclosure
    appearance="plain"
    open={open}
    summary={
      <>
        De {count} wedstrijden<span className="hf-visually-hidden"> van {header}</span>
      </>
    }
  >
    <List as="ol" lines plain role="list">
      {matches.slice(0, count).map(([club, score, line]) => (
        <List.Item key={line}>
          <Link href="#wedstrijd">
            {club} <Strong>{score}</Strong>
          </Link>
          <Text appearance="meta">{line}</Text>
        </List.Item>
      ))}
    </List>
  </Disclosure>
)

const row = (figure: number, header: string, seasons: string, extra: Partial<StreakTableRow> = {}): StreakTableRow => ({
  content: button(figure, header),
  figure,
  header,
  meta: seasons,
  ...extra,
})

const columns = ['Op rij', 'Wanneer'] as const

const card = (args: Parameters<typeof StreakTable>[0]) => (
  <div style={{ maxInlineSize: '30rem' }}>
    <Card aria-labelledby="reeksen-kop">
      <Heading id="reeksen-kop" level={2}>
        Zegereeksen
      </Heading>
      <StreakTable {...args} />
      <Text appearance="meta">Alle wedstrijden tellen, ook de beker en Europa.</Text>
    </Card>
  </div>
)

export const Default = meta.story({
  args: {
    caption: 'De langste reeksen overwinningen van Testclub, alle wedstrijden',
    columns,
    rows: [
      row(3, '19 sep 2026 tot 30 sep 2026', 'Seizoen 2026/27.', {
        content: button(3, '19 sep 2026 tot 30 sep 2026', true),
        label: <Tag tone="open">Loopt nog</Tag>,
      }),
      row(2, '3 okt 2002 tot 30 jul 2003', 'Seizoenen 2002/03 en 2003/04.'),
      row(2, '12 jul 1997 tot 30 aug 1997', 'Seizoen 1997/98.'),
    ],
  },
  name: 'Drie reeksen, één loopt nog en één open',
  render: card,
})

export const Tied = meta.story({
  args: {
    caption: 'De langste reeksen overwinningen van Testclub in Europa',
    columns,
    rows: [
      row(2, '3 okt 2002 tot 30 jul 2003', 'Seizoenen 2002/03 en 2003/04.'),
      row(2, '19 jul 1997 tot 22 okt 1998', 'Seizoenen 1997/98 en 1998/99.'),
    ],
  },
  name: 'Twee reeksen even lang',
  render: card,
})

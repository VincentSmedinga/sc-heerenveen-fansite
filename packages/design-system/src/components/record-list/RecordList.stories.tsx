import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { PlayerName } from '../player-name/PlayerName'
import { type ListedRecord, RecordList } from './RecordList'

const meta = preview.meta({
  argTypes: {
    records: {
      description:
        'De records. Elk heeft een naam, een getal met het woord eronder en wie het record heeft, met stille woorden erachter. Met `figureSpoken` hoort een schermlezer iets anders dan het getal.',
      table: { type: { summary: 'ListedRecord[]' } },
    },
  },
  component: RecordList,
  parameters: {
    docs: {
      description: {
        component: [
          'Een lijst met records zet bij elk record het getal groot, met de naam of namen ernaast, zodat de bezoeker de kaart in één blik kan lezen. Kies hem voor records in een kaart; voor een rij grote getallen bovenaan een pagina zijn er `KeyFigures`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/RecordList',
})

const player = (givenName: string, surname: string) => <PlayerName givenName={givenName} surname={surname} />
const match = (words: string) => <Link href="#wedstrijd">{words}</Link>

const records: ListedRecord[] = [
  {
    figure: '31',
    holders: [{ detail: 'seizoen 1999/00', key: 'a', name: player('Test', 'Speler') }],
    key: 'season',
    name: 'Meeste doelpunten in één seizoen',
    word: 'doelpunten',
  },
  {
    figure: '4',
    holders: [
      { detail: 'tegen Testclub, 12 mrt 1994', key: 'a', name: player('Test', 'Speler') },
      { detail: match('tegen Proefstad United, 28 okt 1997'), key: 'b', name: player('Proef', 'van der Veld') },
    ],
    key: 'match',
    name: 'Meeste doelpunten in één wedstrijd',
    word: 'doelpunten',
  },
  {
    figure: '16',
    holders: [{ detail: match('tegen Testclub, 8 dec 1996'), key: 'a', name: player('Jong', 'Speler') }],
    key: 'youngest',
    name: 'Jongste doelpuntenmaker',
    word: 'jaar en 284 dagen',
  },
  {
    figure: '1’',
    figureSpoken: 'minuut 1',
    holders: [{ detail: match('tegen Proefstad United, 21 aug 2010'), key: 'a', name: player('Snelle', 'Speler') }],
    key: 'fastest',
    name: 'Snelste doelpunt',
  },
]

const inCard = (list: React.ReactNode) => (
  <Card aria-labelledby="records">
    <Heading id="records" level={2}>
      Records
    </Heading>
    {list}
  </Card>
)

export const Default = meta.story({
  args: { records },
  name: 'In een kaart',
  render: (args) => inCard(<RecordList {...args} />),
})

export const Narrow = meta.story({
  name: 'In een smalle kaart, het getal boven de namen',
  render: () => <div style={{ maxInlineSize: '17rem' }}>{inCard(<RecordList records={records} />)}</div>,
})

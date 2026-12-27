import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { Link } from '../link/Link'
import { Match } from '../match/Match'
import { Text } from '../text/Text'
import { List, listElements } from './List'

const meta = preview.meta({
  argTypes: {
    as: {
      control: 'radio',
      description:
        'Het element: een opsomming of een genummerde lijst. Alleen een genummerde lijst heeft `start` en `reversed`.',
      options: listElements,
    },
    columns: {
      control: 'boolean',
      description:
        'De items in twee kolommen, na elkaar: eerst de eerste helft naar beneden, dan de rest. De leesvolgorde blijft die van de code.',
    },
    lines: {
      control: 'boolean',
      description:
        'Een dunne lijn boven elk item, zonder opsommingstekens: voor rijen met korte gegevens, zoals wedstrijden met hun uitslag.',
    },
    loose: {
      control: 'boolean',
      description: 'Een ruime lijst, zoals Markdown die kent: elk item heeft ruimte onder zich.',
    },
    openTop: {
      control: 'boolean',
      description:
        'Geen lijn en geen ruimte boven het eerste item, voor een lijst met lijnen die bovenaan haar kaart staat.',
    },
    plain: {
      control: 'boolean',
      description: 'Een lijst zonder opsommingstekens en inspringing, voor korte regels op een telefoon.',
    },
  },
  component: List,
  parameters: {
    docs: {
      description: {
        component: [
          'Een lijst zet dingen onder elkaar die bij elkaar horen, zodat een lezer ze in één oogopslag ziet.',
          'Kies een opsomming als de volgorde er niet toe doet, en een genummerde lijst als de lezer de stappen op volgorde moet doen.',
          'Elk item is een `List.Item`, dat alleen in een lijst werkt.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Componenten/Tekst/List',
})

export const Default = meta.story({
  args: { as: 'ul', loose: false },
  name: 'Lijst',
  render: ({ as, ...args }) => {
    const items = (
      <>
        <List.Item>Nieuws over sc Heerenveen uit de media</List.Item>
        <List.Item>De nieuwste discussies op het forum</List.Item>
        <List.Item>De stand en de uitslagen</List.Item>
      </>
    )

    return as === 'ol' ? (
      <List {...args} as="ol">
        {items}
      </List>
    ) : (
      <List {...args}>{items}</List>
    )
  },
})

export const Plain = meta.story({
  name: 'Zonder opsommingstekens',
  render: () => (
    <List plain role="list">
      <List.Item>Nieuws over sc Heerenveen uit de media</List.Item>
      <List.Item>De nieuwste discussies op het forum</List.Item>
      <List.Item>De stand en de uitslagen</List.Item>
    </List>
  ),
})

export const Columns = meta.story({
  name: 'In twee kolommen',
  render: () => (
    <List columns plain role="list">
      <List.Item>Europa 12</List.Item>
      <List.Item>Afrika 5</List.Item>
      <List.Item>Azië 2</List.Item>
      <List.Item>Noord-Amerika 1</List.Item>
      <List.Item>Zuid-Amerika 0</List.Item>
      <List.Item>Oceanië 0</List.Item>
    </List>
  ),
})

export const Across = meta.story({
  args: {},
  render: () => (
    <List across loose plain role="list">
      <List.Item>Na rust stond er een ander elftal. Die tweede goal was de mooiste van het seizoen.</List.Item>
      <List.Item>Achterin stond het als een huis. Zo win je wedstrijden in december.</List.Item>
      <List.Item>Haar eerste wedstrijd. Ze wilde al weten wanneer we weer gaan.</List.Item>
    </List>
  ),
})

export const AcrossShort = meta.story({
  name: 'Korte items naast elkaar',
  render: () => (
    <List across="short" plain role="list">
      <List.Item>
        <Match
          competition="Eredivisie"
          dateTime="2026-10-24"
          goalsAgainst={1}
          goalsFor={3}
          home
          opponent="Testclub"
          round="Speelronde 9"
          status="played"
          time="24 okt 2026"
        />
      </List.Item>
      <List.Item>
        <Match
          competition="Eredivisie"
          dateTime="2026-10-17"
          goalsAgainst={2}
          goalsFor={2}
          home={false}
          opponent="Voorbeeld United"
          round="Speelronde 8"
          status="played"
          time="17 okt 2026"
        />
      </List.Item>
      <List.Item>
        <Match
          competition="KNVB Beker"
          dateTime="2026-10-03"
          goalsAgainst={0}
          goalsFor={1}
          home
          opponent="SV Proefdorp"
          round="Eerste ronde"
          status="played"
          time="3 okt 2026"
        />
      </List.Item>
    </List>
  ),
})

export const Lines = meta.story({
  name: 'Met lijnen',
  render: () => (
    <List lines role="list">
      <List.Item>
        <Text>Testdorp FC 2–0</Text>
        <Text appearance="meta">Eredivisie · Speelronde 9</Text>
      </List.Item>
      <List.Item>
        <Text>Voorbeeld United 1–0</Text>
        <Text appearance="meta">Eredivisie · Speelronde 6</Text>
      </List.Item>
      <List.Item>
        <Text>SV Proefdorp 3–0</Text>
        <Text appearance="meta">KNVB Beker · Eerste ronde</Text>
      </List.Item>
    </List>
  ),
})

export const Numbered = meta.story({
  name: 'Genummerde lijst',
  render: () => (
    <List as="ol">
      <List.Item>Stuur ons de link naar het bericht dat weg moet.</List.Item>
      <List.Item>Vertel erbij wie je bent en waarom het weg moet.</List.Item>
    </List>
  ),
})

export const Loose = meta.story({
  name: 'Ruime lijst met alinea’s',
  parameters: {
    docs: {
      description: {
        story:
          'De ruimte staat tussen de items, dus een item zonder alinea krijgt evenveel als een item met een alinea. Onder de lijst staat evenveel ruimte als onder een gewone lijst.',
      },
    },
  },
  render: () => (
    <div className="hf-flow">
      <List loose>
        <List.Item>
          <Link href="#testkrant">Testkrant</Link>
          <Text>Een verzonnen dagblad om de site mee te testen. Het schrijft elke dag over sc Heerenveen.</Text>
        </List.Item>
        <List.Item>
          <Link href="#proefforum">Proefforum</Link>
        </List.Item>
        <List.Item>
          <Link href="#testpodcast">Testpodcast</Link>
          <Text>Een verzonnen podcast waarin fans na elke wedstrijd napraten.</Text>
        </List.Item>
      </List>
      <Text>Onder de lijst staat evenveel ruimte als onder een gewone lijst.</Text>
    </div>
  ),
})

export const UnderAHeading = meta.story({
  name: 'Met lijnen onder een kop',
  parameters: {
    docs: {
      description: {
        story:
          'Staat de lijst direct onder haar kop, of bovenaan haar kaart, dan hoort ze bij wat erboven staat: boven het eerste item staat geen lijn. Staat er tekst tussen, dan blijft de lijn.',
      },
    },
  },
  render: () => (
    <div className="hf-flow">
      <Card aria-labelledby="direct-onder-de-kop">
        <Heading id="direct-onder-de-kop" level={2}>
          Direct onder de kop
        </Heading>
        <List lines role="list">
          <List.Item>Testdorp FC 2–0</List.Item>
          <List.Item>Voorbeeld United 1–0</List.Item>
        </List>
      </Card>
      <Card aria-labelledby="met-tekst-ertussen">
        <Heading id="met-tekst-ertussen" level={2}>
          Met tekst ertussen
        </Heading>
        <Text>Twee verzonnen uitslagen.</Text>
        <List lines role="list">
          <List.Item>Testdorp FC 2–0</List.Item>
          <List.Item>Voorbeeld United 1–0</List.Item>
        </List>
      </Card>
    </div>
  ),
})

export const OpenTop = meta.story({
  name: 'Zonder lijn boven het eerste item',
  render: () => (
    <List lines openTop role="list">
      <List.Item>Nieuws over sc Heerenveen uit de media</List.Item>
      <List.Item>De nieuwste discussies op het forum</List.Item>
    </List>
  ),
})

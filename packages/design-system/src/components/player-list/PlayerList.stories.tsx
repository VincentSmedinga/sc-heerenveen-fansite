import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { PlayerList } from './PlayerList'

const meta = preview.meta({
  argTypes: {
    players: { description: 'De spelers in de volgorde waarin ze gelezen worden.' },
  },
  component: PlayerList,
  parameters: {
    docs: {
      description: {
        component: [
          'Een lijst met spelers voor een lange pagina: de achternaam op het gewicht van een naam, dan de voornaam (of met `order` de voornaam eerst, voor zoekresultaten), en eronder wat we van zijn tijd bij ons weten.',
          'Een speler zonder pagina is gewone tekst. Zet de lijst onder een kop van niveau 2 die zegt wat de lijst groepeert.',
          'Op papier staan de spelers met drie naast elkaar, van links naar rechts.',
          'Hij is gebouwd uit `PlayerName` en `Link`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/PlayerList',
})

export const Default = meta.story({
  args: {
    players: [
      { facts: 'Verdediger · 2013–2017, 2021–2023', href: '#', key: 'a', rest: 'Joost van', surname: 'Aken' },
      { facts: 'Aanvaller · 2024/25', href: '#', key: 'b', rest: 'Alfreð', surname: 'Finnbogason' },
      { facts: 'Middenvelder · sinds 2024', href: '#', key: 'c', rest: 'Luka', surname: 'Ødegaard' },
      { facts: '2009/10', key: 'd', surname: 'Dinho' },
    ],
  },
  name: 'Spelers in een kaart',
  render: (args) => (
    <Card aria-labelledby="spelers-lijst">
      <Heading id="spelers-lijst" level={2}>
        A
      </Heading>
      <PlayerList {...args} />
    </Card>
  ),
})

export const GivenNameFirst = meta.story({
  args: {
    order: 'given-first',
    players: [
      { facts: 'Verdediger · 2013/14 – 2022/23', href: '#', key: 'a', rest: 'Joost', surname: 'van Aken' },
      { facts: 'Aanvaller · 2024/25', href: '#', key: 'b', rest: 'Alfreð', surname: 'Finnbogason' },
      { facts: '2009/10', key: 'c', surname: 'Dinho' },
    ],
  },
  name: 'Voornaam eerst, voor zoekresultaten',
  render: (args) => (
    <Card aria-labelledby="spelers-resultaten">
      <Heading id="spelers-resultaten" level={2}>
        3 spelers voor „an”
      </Heading>
      <PlayerList {...args} />
    </Card>
  ),
})

export const Wide = meta.story({
  name: 'In een brede kolom twee kolommen, in een smalle één',
  render: () => {
    const players = [
      { facts: 'Verdediger · 2013–2017', key: 'a', rest: 'Joost van', surname: 'Aken' },
      { facts: 'Aanvaller · 2024/25', key: 'b', rest: 'Alfreð', surname: 'Finnbogason' },
      { facts: 'Middenvelder · sinds 2024', key: 'c', rest: 'Luka', surname: 'Ødegaard' },
      { facts: '2009/10', key: 'd', surname: 'Dinho' },
    ]

    return (
      <div className="hf-flow">
        <div style={{ maxInlineSize: '40rem' }}>
          <PlayerList players={players} />
        </div>
        <div style={{ maxInlineSize: '18rem' }}>
          <PlayerList players={players} />
        </div>
      </div>
    )
  },
})

export const ThreeColumns = meta.story({
  name: 'Drie kolommen in een brede kaart, twee in een kaart van een tablet, één op een telefoon',
  render: () => {
    const players = [
      { facts: 'mrt 2025 – nu', key: 'a', rest: 'Voornaam', surname: 'Proefman' },
      { facts: 'interim · feb 2025 – mrt 2025', key: 'b', rest: 'Voornaam', surname: 'Nepper' },
      { facts: '2024 – feb 2025', key: 'c', rest: 'Voornaam', surname: 'van Testvoort' },
      { facts: 'jul 2022 – jun 2024', key: 'd', rest: 'Voornaam', surname: 'Demo' },
      { facts: 'interim · feb 2022 – jun 2022', key: 'e', rest: 'Voornaam', surname: 'Schets' },
      { facts: 'apr 2019 – jan 2022', key: 'f', rest: 'Voornaam', surname: 'Kladblok' },
    ]

    return (
      <div className="hf-flow">
        {['70rem', '40rem', '18rem'].map((width) => (
          <div key={width} style={{ maxInlineSize: width }}>
            <PlayerList columns={3} order="given-first" players={players} />
          </div>
        ))}
      </div>
    )
  },
})

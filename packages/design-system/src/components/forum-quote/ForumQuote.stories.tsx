import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { CardLink } from '../card-link/CardLink'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { List } from '../list/List'
import { Text } from '../text/Text'
import { ForumQuote } from './ForumQuote'

const meta = preview.meta({
  argTypes: {
    children: { description: 'De tekst van het bericht zoals hij is ingevoerd, zonder aanhalingstekens.' },
    href: { description: 'Het adres van het bericht op het forum. Het is ook de `cite` van het citaat.' },
    screenName: { description: 'De schermnaam van het lid, als gewone tekst.' },
  },
  component: ForumQuote,
  parameters: {
    docs: {
      description: {
        component: [
          'Een citaat uit een bericht van ons eigen forum, met de bron eronder: de schermnaam van het lid en een link naar het bericht.',
          'Kies dit onderdeel voor elke tekst van een forumlid; zonder bron en zonder link naar het bericht staat een citaat niet op de site (zie Redactie, "Ons eigen forum").',
          'De schermnaam is gewone tekst, zonder avatar en zonder link naar een profiel.',
          'Zet de citaten in een `List` in een `Card` onder een kop van niveau 2.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/ForumQuote',
})

// The quotes and the names are made up.
const renderCard = () => (
  <div style={{ maxInlineSize: '28rem' }}>
    <Card aria-labelledby="citaten-kop">
      <Heading id="citaten-kop" level={2}>
        Wat supporters ervan vonden
      </Heading>
      <List loose plain role="list">
        <List.Item>
          <ForumQuote href="#bericht-1" screenName="Zuidtribune">
            Wat een tweede helft! Na rust hadden we eindelijk lucht en dat was te zien.
          </ForumQuote>
        </List.Item>
        <List.Item>
          <ForumQuote href="#bericht-2" screenName="Thialfjochie">
            Goeie start van het seizoen […] ik had dit niet verwacht.
          </ForumQuote>
        </List.Item>
      </List>
      <CardLink href="https://forum.test/discussion/1/verzonnen-draad">Lees de hele draad op het forum</CardLink>
      <Text appearance="meta">
        Staat jouw bericht hier en wil je dat het weg is? Laat het ons weten via het contactformulier.
      </Text>
    </Card>
  </div>
)

export const Default = meta.story({
  args: {
    children: 'Wat een tweede helft! Na rust hadden we eindelijk lucht en dat was te zien.',
    href: '#bericht-1',
    screenName: 'Zuidtribune',
  },
  name: 'Citaat',
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <ForumQuote {...args} />
    </div>
  ),
})

export const InACard = meta.story({
  name: 'In een kaart, met twee citaten en de link naar de draad',
  render: renderCard,
})

export const InACardWithoutThread = meta.story({
  name: 'In een kaart, zonder link naar de draad',
  render: () => (
    <div style={{ maxInlineSize: '28rem' }}>
      <Card aria-labelledby="citaten-zonder-draad">
        <Heading id="citaten-zonder-draad" level={2}>
          Wat supporters ervan vonden
        </Heading>
        <List loose plain role="list">
          <List.Item>
            <ForumQuote href="#bericht-3" screenName="Zuidtribune">
              Wat een tweede helft! Na rust hadden we eindelijk lucht en dat was te zien.
            </ForumQuote>
          </List.Item>
        </List>
        <Text appearance="meta">
          Staat jouw bericht hier en wil je dat het weg is? Laat het ons weten via het contactformulier.
        </Text>
      </Card>
    </div>
  ),
})

export const WithParagraphs = meta.story({
  name: "Een citaat met alinea's",
  render: () => (
    <div style={{ maxInlineSize: '24rem' }}>
      <ForumQuote href="#bericht-5" screenName="Thialfjochie">
        {'Goeie start van het seizoen […] ik had dit niet verwacht.\n\nVolgende week maar weer zo.'}
      </ForumQuote>
    </div>
  ),
})

export const Long = meta.story({
  name: 'Een lang citaat, met een lang woord en een lange schermnaam',
  render: () => (
    <div style={{ maxInlineSize: '16rem' }}>
      <ForumQuote
        href="#bericht-4"
        screenName="Een fan met een erg lange schermnaam zonder spaties: Tribunetijger_van_het_noorden"
      >
        Een lang citaat dat over meerdere regels loopt, met een woord als aanvalsvoetbalsupportersvereniging en een
        adres als https://forum.test/discussion/1/een-hele-lange-draad-over-de-wedstrijd-van-zondag/p12345 erin, zodat
        te zien is dat de tekst afbreekt en de pagina niet opzij schuift.
      </ForumQuote>
    </div>
  ),
})

export const Dark = meta.story({
  globals: { theme: 'dark' },
  name: 'In een kaart, donker',
  render: renderCard,
})

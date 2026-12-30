import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { List } from '../list/List'
import { MarkRow } from '../mark-row/MarkRow'
import { SourcesDisclosure } from '../sources-disclosure/SourcesDisclosure'
import { Text } from '../text/Text'
import { Match } from './Match'

const meta = preview.meta({
  component: Match,
  parameters: {
    docs: {
      description: {
        component: [
          'Een wedstrijd van sc Heerenveen 1, als regel in een lijst: bovenaan de competitie en de ronde, dan de twee clubs met de uitslag ertussen, eventueel de doelpuntenmakers, en onderaan het stadion en de scheidsrechter. De dag staat bij een gespeelde wedstrijd achter de ronde, en bij een wedstrijd zonder uitslag vooraan in de regel onder de clubs.',
          'De twee metaregels hebben elk een vaste volgorde: competitie, ronde, dag bij een uitslag; dag, stadion, toeschouwers (alleen bij een uitslag), scheidsrechter bij een wedstrijd zonder uitslag. De onderste regel is er dan altijd, ook voor "Uitgesteld" en "Geannuleerd". Een onderdeel breekt niet in tweeën, dus een regel die te lang is, breekt tussen twee onderdelen. De pagina bepaalt wat er staat door iets door te geven of weg te laten: laat `competition` weg onder een kop die de competitie al noemt, en geef `stadium` en `referee` alleen mee waar de lijst die details wil.',
          'Kies hem waar de kop over wedstrijden gaat. Dat is een lijst om door te bladeren, zoals een seizoen of alle wedstrijden tegen één club. Het is ook één wedstrijd waarvoor je kiest, voorspelt of cijfers geeft, of waarvan je de uitslag ziet. Gaat de kop over iets anders, zoals een speler of je punten, en zegt de wedstrijd alleen waar dat vandaan komt, kies dan `ShortMatch`.',
          'De thuisclub staat eerst en de uitslag heeft de kleur van de uitkomst voor sc Heerenveen, nooit als enig teken. Voor een lijst met de wedstrijden van een andere club geef je `club` mee: de kleur en de zwaardere naam zijn dan van die club, en een schermlezer hoort ook winst, gelijk of verlies. Een wedstrijd kan nog moeten komen, uitgesteld of geannuleerd zijn, live gaan, na verlenging of strafschoppen eindigen, of nog geen uitslag hebben.',
          'Een wedstrijd met een eigen pagina (`recordHref`) heeft de regel met de twee clubs en de uitslag als link. De namen en het streepje hebben de kleur van een link, de uitslag houdt de kleur van de uitkomst, en de regel is onderstreept als een gewone link, en dikker onder de muis en bij focus van het toetsenbord. Een schermlezer hoort wat er staat en dan waar de link heen gaat, en bij een gespeelde wedstrijd de dag, zoals "sc Heerenveen 2 tegen 0 Ajax, wedstrijd, 24 okt 2015". Zo heten twee wedstrijden met dezelfde uitslag niet hetzelfde. Een wedstrijd zonder pagina is gewone tekst. De andere regels staan buiten de link.',
          'Zet hem in een `List.Item` met `role="list"` op de `List`, in een `Card` onder een kop van niveau 2. Hij is gebouwd uit `Time` en `Text`, met de uitkomst die ook de andere onderdelen met een uitslag gebruiken.',
          'In een `List` staat boven elke wedstrijd een dunne lijn, met de ruime maat die wedstrijden, nieuws en discussies delen. De eerste heeft er geen als de lijst direct onder haar kop of term staat, of bovenaan haar kaart. Een wedstrijd buiten een lijst, of als omschrijving in een `DescriptionList`, heeft geen lijn.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/Match',
})

// The block as the homepage has it, in the width of the sidebar: the previous and the next
// match. The clubs, the dates and the stadiums are made up, like the data of the seed.
const renderSidebar = () => (
  <div style={{ maxInlineSize: '20rem' }}>
    <Card aria-labelledby="wedstrijden-kop">
      <Heading id="wedstrijden-kop" level={2}>
        Wedstrijden
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-10-25"
            goalsAgainst={0}
            goalsFor={1}
            home={false}
            opponent="Voorbeeld United"
            round="Speelronde 2"
            stadium="Voorbeeldpark"
            status="played"
            time="25 okt 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-11-01T18:45:00Z"
            home
            opponent="Proefstad SV"
            round="Speelronde 3"
            stadium="Stadion Proeflaan"
            status="scheduled"
            time="zo 1 nov 19:45"
          />
        </List.Item>
      </List>
      <SourcesDisclosure compact />
    </Card>
  </div>
)

// Every state a match can be in: still to be played with a kick-off and with only a weekend,
// played at home and away, called off, a cup tie, and a match without a stadium.
const renderStates = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="toestanden-kop">
      <Heading id="toestanden-kop" level={2}>
        Alle toestanden
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-11-04T18:45:00Z"
            home
            opponent="Proefstad SV"
            round="Speelronde 3"
            stadium="Stadion Proeflaan"
            status="scheduled"
            time="wo 4 nov 19:45"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2027-02-12"
            home={false}
            opponent="Nepstad Rangers"
            round="Speelronde 22"
            stadium="Nepstadion"
            status="scheduled"
            time="weekend 12–14 februari"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="KNVB Beker"
            dateTime="2026-11-10T19:00:00Z"
            home={false}
            opponent="SV Proefdorp"
            round="Tweede ronde"
            stadium="Sportpark Proefdorp"
            status="scheduled"
            time="di 10 nov 20:00"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            home
            opponent="Demo Boys"
            round="Speelronde 5"
            stadium="Stadion Proeflaan"
            status="postponed"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            home={false}
            opponent="Voorbeeld United"
            round="Speelronde 27"
            stadium="Voorbeeldpark"
            status="cancelled"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-10-18T16:45:00Z"
            goalsAgainst={0}
            goalsFor={2}
            home
            opponent="Testdorp FC"
            round="Speelronde 1"
            stadium="Stadion Proeflaan"
            status="played"
            time="18 okt 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-10-25T18:45:00Z"
            goalsAgainst={3}
            goalsFor={1}
            home={false}
            opponent="Voorbeeld United"
            round="Speelronde 2"
            status="played"
            time="25 okt 2026"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

// The outcomes seen from the side of sc Heerenveen: a win, a loss and a draw, each at home and
// away, and a level cup tie, which is neutral too. The clubs and the grounds are made up.
const results = [
  { away: [0, 2], competition: 'Eredivisie', home: [2, 0], round: 'Speelronde 1' },
  { away: [3, 1], competition: 'Eredivisie', home: [1, 3], round: 'Speelronde 2' },
  { away: [1, 1], competition: 'Eredivisie', home: [1, 1], round: 'Speelronde 3' },
  { away: [2, 2], competition: 'KNVB Beker', home: [2, 2], round: 'Tweede ronde' },
] as const

const renderResults = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="uitslagen-kop">
      <Heading id="uitslagen-kop" level={2}>
        Uitslagen
      </Heading>
      <List role="list">
        {results.flatMap(({ away, competition, home, round }) => [
          <List.Item key={`${round}-thuis`}>
            <Match
              competition={competition}
              dateTime="2026-10-18"
              goalsAgainst={home[1]}
              goalsFor={home[0]}
              home
              opponent="Proefstad SV"
              round={round}
              stadium="Stadion Proeflaan"
              status="played"
              time="18 okt 2026"
            />
          </List.Item>,
          <List.Item key={`${round}-uit`}>
            <Match
              competition={competition}
              dateTime="2026-10-25"
              goalsAgainst={away[0]}
              goalsFor={away[1]}
              home={false}
              opponent="Voorbeeld United"
              round={round}
              stadium="Voorbeeldpark"
              status="played"
              time="25 okt 2026"
            />
          </List.Item>,
        ])}
      </List>
    </Card>
  </div>
)

// Cup ties decided after extra time: a win away with the score after 90 minutes, a win on
// penalties at home without it, a loss on penalties away with a score after 90 minutes that
// equals the result, and a win at home without it. The legend under the list is what the site
// puts there.
const renderCup = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="beker-kop">
      <Heading id="beker-kop" level={2}>
        Beker
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            afterNinetyAgainst={1}
            afterNinetyFor={1}
            competition="KNVB Beker"
            dateTime="2026-11-25"
            extraTime
            goalsAgainst={1}
            goalsFor={2}
            home={false}
            opponent="Testdorp FC"
            round="Eerste ronde"
            stadium="Sportpark Proefdorp"
            status="played"
            time="25 nov 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="KNVB Beker"
            dateTime="2026-12-02"
            extraTime
            goalsAgainst={1}
            goalsFor={1}
            home
            opponent="Voorbeeld United"
            penaltiesAgainst={3}
            penaltiesFor={4}
            round="Tweede ronde"
            stadium="Stadion Proeflaan"
            status="played"
            time="2 dec 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            afterNinetyAgainst={2}
            afterNinetyFor={2}
            competition="KNVB Beker"
            dateTime="2027-01-20"
            extraTime
            goalsAgainst={2}
            goalsFor={2}
            home={false}
            opponent="Proefstad SV"
            penaltiesAgainst={5}
            penaltiesFor={4}
            round="Achtste finale"
            stadium="Stadion Proeflaan"
            status="played"
            time="20 jan 2027"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="KNVB Beker"
            dateTime="2027-02-03"
            extraTime
            goalsAgainst={2}
            goalsFor={3}
            home
            opponent="Maquette FC"
            round="Kwartfinale"
            stadium="Abe Lenstra Stadion"
            status="played"
            time="3 feb 2027"
          />
        </List.Item>
      </List>
      <Text appearance="meta">n.v. na verlenging, n.s. na strafschoppen</Text>
    </Card>
  </div>
)

// Played matches with their scorers: goals of one club only, of both, a penalty, an own goal,
// added time, a player with two goals, extra time and a very long name. The clubs and the
// players are made up, like the data of the seed.
const renderScorers = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="doelpunten-kop">
      <Heading id="doelpunten-kop" level={2}>
        Doelpuntenmakers
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-10-18"
            goals={[
              { minute: 34, ours: true, player: 'Piet Proefman' },
              { minute: 45, ours: true, player: 'Nina Nepper', stoppageMinutes: 1 },
              { minute: 62, ours: true, player: 'Daan van der Dummydijk' },
              { minute: 80, ours: false, player: 'Tom van Teststraat' },
              { minute: 88, ours: true, player: 'Van Oefenhoek' },
            ]}
            goalsAgainst={1}
            goalsFor={4}
            home
            opponent="Testdorp FC"
            round="Speelronde 1"
            stadium="Stadion Proeflaan"
            status="played"
            time="18 okt 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-10-25"
            goals={[
              { minute: 12, ours: true, player: 'Piet Proefman' },
              { minute: 77, ours: true, player: 'Piet Proefman' },
            ]}
            goalsAgainst={0}
            goalsFor={2}
            home={false}
            opponent="Voorbeeld United"
            round="Speelronde 2"
            stadium="Voorbeeldpark"
            status="played"
            time="25 okt 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-11-01"
            goals={[
              { minute: 7, ours: false, ownGoal: true, player: 'Karel de Kopie' },
              { minute: 23, ours: false, penalty: true, player: 'Tom van Teststraat' },
              { minute: 90, ours: true, player: 'Nina Nepper', stoppageMinutes: 4 },
            ]}
            goalsAgainst={2}
            goalsFor={1}
            home
            opponent="Proefstad SV"
            round="Speelronde 3"
            stadium="Stadion Proeflaan"
            status="played"
            time="1 nov 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="KNVB Beker"
            dateTime="2026-11-25"
            extraTime
            goals={[
              { minute: 18, ours: true, penalty: true, player: 'Piet Proefman' },
              { minute: 70, ours: false, player: 'Maximiliaan van der Voorbeeldstraat-Proefmans' },
              { minute: 105, ours: true, ownGoal: true, player: 'Karel de Kopie' },
            ]}
            goalsAgainst={1}
            goalsFor={2}
            home={false}
            opponent="Oefenstad FC"
            round="Eerste ronde"
            stadium="Sportpark Maquette"
            status="played"
            time="25 nov 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-11-08"
            goalsAgainst={0}
            goalsFor={0}
            home
            opponent="Demo Boys"
            round="Speelronde 4"
            stadium="Stadion Proeflaan"
            status="played"
            time="8 nov 2026"
          />
        </List.Item>
      </List>
      <Text appearance="meta">e.d. eigen doelpunt, str. strafschop, n.v. na verlenging</Text>
    </Card>
  </div>
)

// Matches that have begun and have no result yet: one in the league, one in the cup, and one
// with a day and no kick-off. The clubs are made up, like the data of the seed.
const renderMissing = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="zonder-uitslag-kop">
      <Heading id="zonder-uitslag-kop" level={2}>
        Zonder uitslag
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-10-25T14:30:00Z"
            home
            opponent="Testdorp FC"
            resultMissing
            round="Speelronde 11"
            stadium="Stadion Proeflaan"
            status="scheduled"
            time="zo 25 okt 15:30"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="KNVB Beker"
            dateTime="2026-10-28T19:00:00Z"
            home={false}
            opponent="Voorbeeld United"
            resultMissing
            round="Tweede ronde"
            stadium="Voorbeeldpark"
            status="scheduled"
            time="wo 28 okt 20:00"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="KNVB Beker"
            dateTime="2026-10-24"
            home
            opponent="Proefstad SV"
            resultMissing
            round="Eerste ronde"
            status="scheduled"
            time="weekend 24–26 oktober"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

// A match with a line under it, one without to compare, and one with the line under "Gegevens
// nog niet beschikbaar". The clubs and the stadiums are made up.
const renderNote = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="regel-eronder-kop">
      <Heading id="regel-eronder-kop" level={2}>
        Met een regel eronder
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-05-10"
            goalsAgainst={0}
            goalsFor={2}
            home={false}
            note="Gestaakt in minuut 82. Het restant is op 11 mei gespeeld in het Voorbeeldpark."
            opponent="Testdorp FC"
            round="Speelronde 33"
            stadium="Stadion Proeflaan"
            status="played"
            time="10 mei 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-05-03"
            goalsAgainst={1}
            goalsFor={1}
            home
            opponent="Voorbeeld United"
            round="Speelronde 32"
            stadium="Voorbeeldpark"
            status="played"
            time="3 mei 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-10-25T14:30:00Z"
            home
            note="Gestaakt in minuut 64. Het restant wordt op 28 oktober gespeeld in het Voorbeeldpark."
            opponent="Proefstad SV"
            resultMissing
            round="Speelronde 11"
            stadium="Voorbeeldpark"
            status="scheduled"
            time="zo 25 okt 15:30"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const Sidebar = meta.story({
  name: 'Zijbalk, met de vorige en de volgende wedstrijd',
  render: renderSidebar,
})

export const States = meta.story({
  name: 'Alle toestanden: gepland met en zonder aftrap, beker, uitgesteld, geannuleerd, thuis en uit, gespeeld',
  render: renderStates,
})

export const Results = meta.story({
  name: 'Uitslagen: winst, verlies en gelijkspel, thuis en uit',
  render: renderResults,
})

// A list of the matches of one other club, as under a row of the table of form.
const renderOtherClub = () => (
  <Card aria-labelledby="andere-club-kop">
    <Heading id="andere-club-kop" level={2}>
      Voorbeeld United
    </Heading>
    <List role="list">
      <List.Item>
        <Match
          club="Voorbeeld United"
          dateTime="2026-10-03"
          goalsAgainst={1}
          goalsFor={3}
          home
          opponent="Proefstad SV"
          status="played"
          time="3 okt 2026"
        />
      </List.Item>
      <List.Item>
        <Match
          club="Voorbeeld United"
          dateTime="2026-10-10"
          goalsAgainst={2}
          goalsFor={0}
          home={false}
          opponent="Testdorp FC"
          status="played"
          time="10 okt 2026"
        />
      </List.Item>
    </List>
  </Card>
)

export const OtherClub = meta.story({
  name: 'De wedstrijden van een andere club',
  render: renderOtherClub,
})

export const Cup = meta.story({
  name: 'Beker: na verlenging en na strafschoppen',
  render: renderCup,
})

// Storybook 11 infers a type for this story that is too long for TypeScript to write out
// (TS7056), so it is named here.
export const CupNarrow: ReturnType<typeof meta.story> = meta.story({
  name: 'Na verlenging en strafschoppen op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: de uitslag blijft heel, en de woorden over de verlenging en de strafschoppen gaan naar de volgende regel. Een schermlezer hoort hetzelfde.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('[data-room]') ?? canvasElement

    await expectInside(box)

    // Each part of the result, such as "2–2" and "5–4 n.s.", stays on one line.
    for (const part of box.querySelectorAll('.hf-match-score-part')) {
      const lines = new Set([...part.getClientRects()].map((rect) => Math.round(rect.top)))

      await expect(lines.size).toBe(1)
    }
  },
  render: () => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <Match
        afterNinetyAgainst={2}
        afterNinetyFor={2}
        competition="KNVB Beker"
        dateTime="2027-01-20"
        extraTime
        goalsAgainst={2}
        goalsFor={2}
        home={false}
        opponent="Proefstad SV"
        penaltiesAgainst={5}
        penaltiesFor={4}
        round="Achtste finale"
        status="played"
        time="20 jan 2027"
      />
    </div>
  ),
})

export const Scorers = meta.story({
  name: 'Doelpuntenmakers: een of beide clubs, strafschop, eigen doelpunt, blessuretijd, lange naam',
  render: renderScorers,
})

export const Missing = meta.story({
  name: 'Zonder uitslag: gegevens nog niet beschikbaar',
  render: renderMissing,
})

export const WithNote = meta.story({
  name: 'Met een regel eronder: gestaakt en later uitgespeeld, zonder regel, en naast "Gegevens nog niet beschikbaar"',
  render: renderNote,
})

// Under a heading that names the competition, the first line starts with the round and the
// competition is left out. The clubs and the stadiums are made up.
const renderWithoutCompetition = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="uitslagen-beker-kop">
      <Heading id="uitslagen-beker-kop" level={2}>
        KNVB Beker
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            dateTime="2026-10-28"
            goalsAgainst={0}
            goalsFor={2}
            home
            opponent="Proefstad SV"
            round="Tweede ronde"
            stadium="Stadion Proeflaan"
            status="played"
            time="28 okt 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            dateTime="2026-12-02"
            goalsAgainst={1}
            goalsFor={1}
            home={false}
            opponent="Voorbeeld United"
            round="Achtste finale"
            stadium="Voorbeeldpark"
            status="played"
            time="2 dec 2026"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const WithoutCompetition = meta.story({
  name: 'Zonder competitie: dag en ronde, onder een kop die de competitie noemt',
  render: renderWithoutCompetition,
})

// A season that was stopped: the results list keeps the matches that were never played, in
// their round, and says "Geannuleerd" where a played match has its day. The clubs are made up.
const renderCancelled = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="uitslagen-geannuleerd-kop">
      <Heading id="uitslagen-geannuleerd-kop" level={2}>
        Uitslagen
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            competition="Eredivisie"
            home={false}
            opponent="Voorbeeld United"
            round="Speelronde 28"
            stadium="Voorbeeldpark"
            status="cancelled"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            home
            opponent="Testdorp FC"
            round="Speelronde 27"
            stadium="Stadion Proeflaan"
            status="cancelled"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-03-08"
            goalsAgainst={0}
            goalsFor={2}
            home
            opponent="Proefstad SV"
            round="Speelronde 26"
            stadium="Stadion Proeflaan"
            status="played"
            time="8 mrt 2026"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

// A match of long ago that was played but of which nobody kept the result: the day and the two
// clubs stay, and "Uitslag onbekend" stands where the result would be. The clubs are made up.
const renderResultUnknown = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="uitslagen-onbekend-kop">
      <Heading id="uitslagen-onbekend-kop" level={2}>
        Uitslagen
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="1992-03-08"
            home
            opponent="Voorbeeld United"
            round="Speelronde 27"
            status="result_unknown"
            time="8 mrt 1992"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="1992-03-01"
            goalsAgainst={0}
            goalsFor={2}
            home={false}
            opponent="Proefstad SV"
            round="Speelronde 26"
            status="played"
            time="1 mrt 1992"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const ResultUnknown = meta.story({
  name: 'Uitslag onbekend',
  render: renderResultUnknown,
})

export const Cancelled = meta.story({
  name: 'Geannuleerd: twee wedstrijden die nooit zijn gespeeld, onder een gespeelde',
  render: renderCancelled,
})

// A match with a record has a page of its own, and the line with the clubs is the link. The
// club and the address are made up.
const renderWithRecord = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="uitslagen-wedstrijd-kop">
      <Heading id="uitslagen-wedstrijd-kop" level={2}>
        Eredivisie
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            dateTime="2026-10-24"
            goalsAgainst={0}
            goalsFor={6}
            home
            opponent="Testdorp FC"
            recordHref="#wedstrijd"
            round="Speelronde 1"
            stadium="Stadion Proeflaan"
            status="played"
            time="24 okt 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            dateTime="2026-10-17"
            goalsAgainst={1}
            goalsFor={1}
            home={false}
            opponent="Voorbeeld United"
            round="Speelronde 2"
            stadium="Voorbeeldpark"
            status="played"
            time="17 okt 2026"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const WithRecord = meta.story({
  name: 'Met een pagina: de regel met de clubs is de link naar de wedstrijd, de andere regel is gewone tekst',
  render: renderWithRecord,
})

// A match that is being played and has a page: its line is the link, with no result.
const renderLive = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="live-kop">
      <Heading id="live-kop" level={2}>
        Eredivisie
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            dateTime="2026-11-01T13:30:00Z"
            home
            live
            opponent="Voorbeeld United"
            recordHref="#live"
            round="Speelronde 12"
            stadium="Stadion Proeflaan"
            status="scheduled"
            time="zo 1 nov 14:30"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const Live = meta.story({
  name: 'Wordt gespeeld: de regel met de clubs is de link, zonder uitslag',
  render: renderLive,
})

// A match that has not begun and has a Voorbeschouwing: its line is the link.
const renderPreview = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="voorbeschouwing-kop">
      <Heading id="voorbeschouwing-kop" level={2}>
        Eredivisie
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            dateTime="2026-11-21T19:00:00Z"
            home={false}
            opponent="Voorbeeld United"
            preview
            recordHref="#voorbeschouwing"
            round="Speelronde 13"
            stadium="Voorbeeldpark"
            status="scheduled"
            time="za 21 nov 20:00"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const Preview = meta.story({
  name: 'Nog niet begonnen: de regel met de clubs is de link naar de Voorbeschouwing',
  render: renderPreview,
})

// The goals of an old match: of most goals nobody knows the minute, so they have "?’" in its
// place. The card is as narrow as on a phone of 320 pixels, so the line breaks a few times.
const renderGoalWithoutMinute = () => (
  <div style={{ maxInlineSize: '18rem' }}>
    <Card aria-labelledby="uitslagen-oud-kop">
      <Heading id="uitslagen-oud-kop" level={2}>
        Eredivisie
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            dateTime="1998-05-02"
            goals={[
              { minute: 14, ours: true, player: 'Demo' },
              { minute: null, ours: false, player: 'Dummydijk' },
              { minute: null, ours: true, player: 'Monster' },
              { minute: null, ours: true, player: 'Proefpersoon Voorbeeld' },
              { minute: null, ours: false, player: 'Sjabloonstra' },
              { minute: null, ours: true, player: 'Maquette' },
            ]}
            goalsAgainst={2}
            goalsFor={4}
            home
            opponent="Voorbeeld United"
            round="Speelronde 34"
            stadium="Stadion Proeflaan"
            status="played"
            time="2 mei 1998"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const GoalWithoutMinute = meta.story({
  name: 'Een doelpunt zonder minuut: “?’” in de kleur van de club',
  render: renderGoalWithoutMinute,
})

// The referee ends the last line of a played match; the next match has small lines of its own
// under the clubs. The clubs and the referee are made up.
const renderRefereeAndExtra = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="wedstrijden-extra-kop">
      <Heading id="wedstrijden-extra-kop" level={2}>
        Wedstrijden
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-10-25"
            goalsAgainst={1}
            goalsFor={2}
            home
            opponent="Voorbeeld United"
            referee="Pieter Maquette"
            round="Speelronde 2"
            stadium="Stadion Proeflaan"
            status="played"
            time="25 okt 2026"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-11-08T11:15:00Z"
            extra={
              <>
                <Text appearance="meta">Vorige keer: 12 apr 2026, 2–1</Text>
                <MarkRow
                  marks={[
                    { label: 'winst', mark: 'W', tone: 'positive' },
                    { label: 'gelijk', mark: 'G', tone: 'neutral' },
                    { label: 'verlies', mark: 'V', tone: 'negative' },
                    { label: 'winst', mark: 'W', tone: 'positive' },
                    { label: 'gelijk', mark: 'G', tone: 'neutral' },
                  ]}
                  title="Vorm Testdorp FC"
                />
              </>
            }
            home={false}
            opponent="Testdorp FC"
            round="Speelronde 3"
            stadium="Voorbeeldpark"
            status="scheduled"
            time="zo 8 nov 12:15"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const WithRefereeAndExtra = meta.story({
  name: 'Met de scheidsrechter na het stadion, en kleine regels onder de clubs',
  render: renderRefereeAndExtra,
})

// The two small lines in the cases that decide how long they get: a played match with its
// year at the end of the line above the clubs, one that is still to come with its time first in
// the line under them, a weekend without a time, the longest competition and round, and the
// two cases without a competition. The clubs are made up.
const renderMetaLines = () => (
  <div style={{ maxInlineSize: '24rem' }}>
    <Card aria-labelledby="metaregels-kop">
      <Heading id="metaregels-kop" level={2}>
        Metaregels
      </Heading>
      <List role="list">
        <List.Item>
          <Match
            attendance={26100}
            competition="Eredivisie"
            dateTime="2015-10-24"
            goalsAgainst={0}
            goalsFor={1}
            home
            opponent="Voorbeeld United"
            referee="Jan Voorbeeld"
            round="Speelronde 9"
            stadium="Stadion Proeflaan"
            status="played"
            time="24 okt 2015"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2026-11-07T19:45:00Z"
            home={false}
            opponent="Proefstad SV"
            referee="Karin Proefstad"
            round="Speelronde 13"
            stadium="Voorbeeldpark"
            status="scheduled"
            time="za 7 nov 20:45"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Eredivisie"
            dateTime="2027-02-12"
            home
            opponent="Nepstad Rangers"
            round="Speelronde 22"
            status="scheduled"
            time="weekend 12–14 februari"
          />
        </List.Item>
        <List.Item>
          <Match
            competition="Play-offs Conference League"
            dateTime="2027-05-20T19:00:00Z"
            home={false}
            opponent="SV Proefdorp"
            referee="Jan Voorbeeld"
            round="Eerste ronde, wedstrijd 1/2"
            status="scheduled"
            time="do 20 mei 21:00"
          />
        </List.Item>
        <List.Item>
          <Match
            dateTime="2015-10-31"
            goalsAgainst={2}
            goalsFor={2}
            home={false}
            opponent="Testdorp FC"
            round="Speelronde 10"
            stadium="Stadion Proeflaan"
            status="played"
            time="31 okt 2015"
          />
        </List.Item>
        <List.Item>
          <Match
            dateTime="2027-03-06T19:45:00Z"
            home
            opponent="Proefstad SV"
            round="Speelronde 25"
            status="scheduled"
            time="za 6 mrt 20:45"
          />
        </List.Item>
      </List>
    </Card>
  </div>
)

export const MetaLines = meta.story({
  name: 'Metaregels: de dag bij de ronde of onder de clubs',
  render: renderMetaLines,
})

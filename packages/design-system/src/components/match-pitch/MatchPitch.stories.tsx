import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import { ControlsDocsPage } from '../../docs/ControlsDocsPage'
import { expectInside, largeTextRoom } from '../../docs/large-text'
import { expectWholeWords } from '../../docs/whole-words'
import { Card } from '../card/Card'
import { Heading } from '../heading/Heading'
import { MatchSubstitutes } from '../match-substitutes/MatchSubstitutes'
import { Text } from '../text/Text'
import { MatchPitch, type MatchPitchTeam } from './MatchPitch'
import { type PitchPlayerData } from './PitchPlayer'
import { storySurnames, wholeWordParts } from './story-names'

const meta = preview.meta({
  argTypes: {
    extraTime: { description: 'Of de wedstrijd in verlenging ging. De ringen lopen dan tot 120 minuten.' },
    heading: {
      control: false,
      description:
        'De kop van de kaart. Hij staat links op de regel van de clubs en hun formaties, die dan rechts staan.',
    },
    headingLevel: { description: 'Het niveau van de kop van een team dat niet op het veld staat, boven zijn lijst.' },
    note: {
      control: false,
      description:
        'Een opmerking over het veld, zoals dat een formatie is afgeleid. Ze staat onder de uitleg van de merken en boven de lijst van een team dat niet op het veld staat.',
    },
    opponent: {
      description:
        'De tegenstander: bovenaan op een rechtop veld, rechts op een liggend veld. Laat je hem weg, dan staat alleen sc Heerenveen op het veld, en zegt het onderdeel niets over hem.',
    },
    ours: { description: 'sc Heerenveen: onderaan op een rechtop veld, links op een liggend veld.' },
  },
  component: MatchPitch,
  decorators: [
    // A story about the pitch in a card of a certain width draws its own card.
    (Story, { parameters }) =>
      parameters['ownCard'] === true ? (
        <Story />
      ) : (
        <Card>
          <Story />
        </Card>
      ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'De opstelling van beide teams op een veld, getekend uit de formatie en de volgorde van de spelers; een ring om elke speler toont de minuten die hij speelde, en merken tonen doelpunten, kaarten, wissels en de aanvoerder.',
          'Het veld is zo groot als er teams op staan: beide teams, de helft van één team, of geen veld als er van geen van beide een bruikbare formatie is. Rechtop is de helft van één team vierkant, en hoger als de spelers niet passen.',
          'Zet `placesUnknown` als de volgorde van de spelers niet zegt waar ze stonden: het team krijgt dan een lijst in plaats van een plaats op het veld.',
          'In een `Card` loopt een liggend veld tot de randen van de kaart, en een half veld staat links met wat onder het veld hoort ernaast. Geef de kop van de kaart mee als `heading`, dan staat hij op de regel van de clubs.',
          'Een speler met een pagina (een `href` bij zijn naam) is één link: de schijf en de naam samen, met alleen de naam onderstreept, in de kleur van de tekst.',
          'Een rechtop veld dat breder is dan een telefoon heeft grotere schijven en namen.',
          'Onder elke speler staat zijn hele naam. Op een rechtop veld breekt geen woord van een naam af: past een linie van de formatie niet, dan loopt ze door op een volgende regel en wordt het veld hoger.',
          'Een schermlezer hoort per team op het veld een lijst met één zin per speler. Alleen een team dat niet op het veld staat, heeft eronder een zin, een kop en zijn spelers als lijst, met boven elke naam een dunne lijn.',
          'Achter een naam in die lijst staan zijn doelpunten en kaarten, zoals bij de wissels; een benutte strafschop heeft "str.".',
          'Ging een basisspeler uit die lijst eruit, dan staat achter zijn doelpunten en kaarten de rode pijl met de minuut.',
          '"aanvoerder" staat onder de naam.',
          'De uitblinker van de fans heeft zijn teken achter zijn naam. Op het veld noemt de uitleg van de merken hem; in de lijst staat het woord "uitblinker" erbij. Een wissel krijgt dat in `MatchSubstitutes`.',
          'Hij is gebouwd uit `PitchPlayer`, `PlayerName`, `MatchIcon`, `Winner.Word`, `Heading` en `Tag`.',
        ].join('\n'),
      },
      page: ControlsDocsPage,
    },
  },
  tags: ['autodocs'],
  title: 'Patronen/MatchPitch',
})

const player = (
  shirtNumber: null | number,
  surname: string,
  givenName: string,
  rest: Partial<PitchPlayerData> = {},
): PitchPlayerData => ({ minutesPlayed: 90, name: { givenName, surname }, shirtNumber, ...rest })

// Made-up players and a made-up club, like the data of the seed.
// The numbers of a 4-2-3-1, from the keeper to the attack, each row from left to right: 1, then
// 5 4 3 2, then 6 8, then 11 10 7, then 9.
const ourPlayers = (formationRest: Record<number, Partial<PitchPlayerData>> = {}): PitchPlayerData[] =>
  [
    player(1, 'Demo', 'Rick', { captain: true }),
    player(5, 'Idzenga', 'Thijs', { minutesPlayed: 62, substitutedOffAt: 62 }),
    player(4, 'Nepper', 'Gerrit'),
    player(3, 'Maquette', 'Wim'),
    player(2, 'Proefveld', 'Ties'),
    player(6, 'Boerema', 'Daan', { card: { kind: 'yellow-card', minute: 27 } }),
    player(8, 'Reitsma', 'Milan'),
    player(11, 'Monster', 'Sven'),
    player(10, 'Voorbeeld', 'Jelle', { goals: [{ minute: 12 }] }),
    player(7, 'Schijn', 'Luuk', { minutesPlayed: 78, substitutedOffAt: 78 }),
    player(9, 'Sjabloon', 'Okke', { goals: [{ minute: 58 }, { minute: 90, stoppageMinutes: 2 }] }),
  ].map((one, index) => ({ ...one, ...formationRest[index] }))

const theirPlayers = (): PitchPlayerData[] => [
  player(1, 'Testma', 'Hein'),
  player(3, 'Pilot', 'Arjen'),
  player(5, 'Model', 'Stijn'),
  player(4, 'Dummy', 'Wim', { card: { kind: 'yellow-red-card', minute: 63 }, minutesPlayed: 63 }),
  player(2, 'Mock', 'Joris'),
  player(7, 'Lorem', 'Yannick', { minutesPlayed: 79, substitutedOffAt: 79 }),
  player(6, 'Ipsum', 'Marco'),
  player(8, 'Dolor', 'Ruud'),
  player(11, 'Amet', 'Bas'),
  player(9, 'Sit', 'Dylan', { goals: [{ minute: 34 }], minutesPlayed: 68, substitutedOffAt: 68 }),
  player(10, 'Consectetur', 'Teun', {
    goals: [{ minute: 77, ownGoal: true }],
    minutesPlayed: 55,
    substitutedOffAt: 55,
  }),
]

const ours = (formation: null | string, players = ourPlayers()): MatchPitchTeam => ({
  formation,
  name: 'sc Heerenveen',
  players,
})

const opponent = (formation: null | string, players = theirPlayers(), colour?: string): MatchPitchTeam => ({
  colour,
  formation,
  name: 'Testdorp FC',
  players,
})

// The pitch lies down from 40 rem and stands upright below it: the stories hold it narrow, as
// on a phone or in a column of a wide page, unless they are about the pitch that lies down.
const phone = (Story: () => React.JSX.Element) => (
  <div style={{ inlineSize: '24rem', maxInlineSize: '100%' }}>
    <Story />
  </div>
)

export const Default = meta.story({
  args: {
    extraTime: false,
    headingLevel: 3,
    opponent: opponent('4-4-2'),
    ours: ours('4-2-3-1'),
  },
  decorators: [phone],
  name: 'Een gewone wedstrijd',
})

export const OpponentLightColour = meta.story({
  args: { headingLevel: 3, opponent: opponent('4-4-2', undefined, '#ffd500'), ours: ours('4-2-3-1') },
  decorators: [phone],
  name: 'Een tegenstander met een lichte clubkleur',
})

export const OpponentDarkColour = meta.story({
  args: { headingLevel: 3, opponent: opponent('4-4-2', undefined, '#111111'), ours: ours('4-2-3-1') },
  decorators: [phone],
  name: 'Een tegenstander met een donkere clubkleur',
})

export const OpponentBlueColour = meta.story({
  args: { headingLevel: 3, opponent: opponent('4-4-2', undefined, '#005baa'), ours: ours('4-2-3-1') },
  decorators: [phone],
  name: 'Een tegenstander in blauw, bijna als sc Heerenveen',
})

// The players are named after the place they have in the formation, so a story shows that the
// first player of a row stands on the left hand of the team, on both pitches.
const byPlace = (): PitchPlayerData[] =>
  [
    ['Keeper', 'Doel'],
    ['Linksback', 'Achter'],
    ['Midvoor links', 'Achter'],
    ['Midvoor rechts', 'Achter'],
    ['Rechtsback', 'Achter'],
    ['Linksmidden', 'Midden'],
    ['Centraal links', 'Midden'],
    ['Centraal rechts', 'Midden'],
    ['Rechtsmidden', 'Midden'],
    ['Spits links', 'Voor'],
    ['Spits rechts', 'Voor'],
  ].map(([surname, givenName], index) => player(index + 1, surname ?? '', givenName ?? ''))

export const LeftToRight = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2', byPlace()),
    ours: ours('4-4-2', byPlace()),
  },
  decorators: [phone],
  name: 'Een rij loopt van links naar rechts',
})

export const LeftToRightLyingDown = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2', byPlace()),
    ours: ours('4-4-2', byPlace()),
  },
  name: 'Een rij loopt van links naar rechts, liggend',
})

export const FiveInARow = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2'),
    ours: ours('3-5-2'),
  },
  decorators: [phone],
  name: 'Vijf spelers in een rij',
})

export const SixInARow = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2'),
    ours: ours('6-3-1'),
  },
  decorators: [phone],
  name: 'Zes spelers in een rij',
})

export const FiveRows = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('3-1-4-2'),
    ours: ours('4-1-2-1-2'),
  },
  decorators: [phone],
  name: 'Vijf rijen',
})

// Surnames as long as the longest of our players, on both teams.
const realisticPlayers = (): PitchPlayerData[] =>
  storySurnames.map((surname, index) =>
    player(index + 1, surname, 'Rick', {
      captain: index === 0,
      ...(index % 3 === 1 ? { card: { kind: 'yellow-card', minute: 27 } } : {}),
      ...(index % 4 === 2 ? { goals: [{ minute: 12 }] } : {}),
    }),
  )

export const LongNames = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('5-3-2', realisticPlayers()),
    ours: ours('4-3-3', realisticPlayers()),
  },
  name: 'Lange namen: een linie loopt door op een volgende regel',
  play: async ({ canvasElement }) => {
    const room = canvasElement.querySelector<HTMLElement>('[data-room]')!
    const narrow = room.style.inlineSize

    try {
      // A card on a phone of 320 and 390 pixels, with text at 200% and at 100%.
      for (const width of ['8rem', '10rem', '16rem', '20.25rem']) {
        room.style.inlineSize = width
        await expectWholeWords(room, wholeWordParts)
        await expectPlayersApart(room)
        await expectRowsCloserThanLines(room)
      }
    } finally {
      room.style.inlineSize = narrow
    }
  },
  render: (args) => (
    <div className="hf-flow" data-room style={{ inlineSize: '10rem', maxInlineSize: '100%' }}>
      <MatchPitch {...args} />
      <MatchPitch
        {...args}
        opponent={opponent('4-4-2', realisticPlayers())}
        ours={ours('4-2-3-1', realisticPlayers())}
      />
    </div>
  ),
})

// The longest names a pitch has to fit, all made up.
const longPlayers = (): PitchPlayerData[] =>
  [
    ['Onwaarschijnlijkheidsveldman', 'Rick'],
    ['Proefveld-Voorbeeldstra', 'Thijs'],
    ['van der Meulen-Voorbeeld', 'Gerrit'],
    ['Wimmelbergenhuizen', 'Wim'],
    ['Sjabloonsma', 'Ties'],
    ['Maquettewoud', 'Daan'],
    ['van den Proefpolder', 'Milan'],
    ['Dummywoudstra', 'Sven'],
    ['Monsterhuizen-Demo', 'Jelle'],
    ['Voorbeeldstra', 'Luuk'],
    ['Testdorpermeer', 'Okke'],
  ].map(([surname, givenName], index) =>
    player(index + 1, surname ?? '', givenName ?? '', {
      captain: index === 0,
      ...(index % 3 === 1 ? { card: { kind: 'yellow-card', minute: 27 } } : {}),
      ...(index % 4 === 2 ? { goals: [{ minute: 12 }] } : {}),
      ...(index % 3 === 0 ? { minutesPlayed: 62, substitutedOffAt: 62 } : {}),
    }),
  )

export const HeaviestCases = meta.story({
  args: { headingLevel: 3, opponent: opponent('3-7', longPlayers()), ours: ours('6-3-1', longPlayers()) },
  // As narrow as in a card on a phone of 320 pixels.
  decorators: [
    (Story) => (
      <div style={{ inlineSize: '18rem', maxInlineSize: '100%' }}>
        <Story />
      </div>
    ),
  ],
  name: 'Lange namen met zes en zeven in een rij, vijf rijen en een half veld',
  render: (args) => (
    <div className="hf-flow">
      <MatchPitch {...args} />
      <MatchPitch {...args} opponent={opponent('3-1-4-2', longPlayers())} ours={ours('4-1-2-1-2', longPlayers())} />
      <MatchPitch {...args} opponent={opponent(null, longPlayers())} ours={ours('2-7-1', longPlayers())} />
    </div>
  ),
})

// Every player with all the marks, and a long made-up name: the most there is to draw.
// Every other player has seven goals, the others goals and own goals, so two marks.
const allMarks = (): PitchPlayerData[] =>
  longPlayers().map((one, index) => ({
    ...one,
    captain: true,
    card: { kind: 'yellow-card', minute: 27 },
    goals: [12, 18, 29, 34, 51, 66, 78].map((minute, goal) => ({ minute, ownGoal: index % 2 === 1 && goal > 4 })),
    minutesPlayed: 62,
    substitutedOffAt: 62,
  }))

/** A part of the drawing of a player: the disc and a mark of one sign are round. */
type Shape = { box: DOMRect; round: boolean }

const shapesOf = (player: Element): Shape[] =>
  [...player.querySelectorAll('.hf-pitch-player-disc, .hf-pitch-player-mark, .hf-pitch-player-surname')].map(
    (part) => ({
      box: part.getBoundingClientRect(),
      round: !part.matches('.hf-pitch-player-surname, .hf-pitch-player-mark-count'),
    }),
  )

/** How many pixels two shapes reach into each other: nothing or less when they are apart. */
const reach = (a: Shape, b: Shape) => {
  const middle = ({ box }: Shape) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 })

  if (a.round && b.round) {
    return (a.box.width + b.box.width) / 2 - Math.hypot(middle(a).x - middle(b).x, middle(a).y - middle(b).y)
  }

  if (a.round || b.round) {
    const [circle, label] = a.round ? [a, b] : [b, a]
    const { x, y } = middle(circle)

    return (
      circle.box.width / 2 -
      Math.hypot(
        Math.max(label.box.left - x, 0, x - label.box.right),
        Math.max(label.box.top - y, 0, y - label.box.bottom),
      )
    )
  }

  return Math.min(
    Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left),
    Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top),
  )
}

/**
 * The rows of one line of the formation stand closer to each other than two lines do: the room
 * under the names of a row, to the discs of the next one.
 */
const expectRowsCloserThanLines = async (part: Element) => {
  const within: number[] = []
  const between: number[] = []

  for (const list of part.querySelectorAll('.hf-match-pitch-team')) {
    const rows = new Map<number, { bottom: number; line: number; top: number }>()

    for (const player of list.querySelectorAll<HTMLElement>(':scope > .hf-pitch-player')) {
      const { bottom, top } = player.querySelector('.hf-pitch-player-drawing')!.getBoundingClientRect()
      const row = rows.get(Math.round(top))
      const line = Math.floor(Number(player.style.getPropertyValue('--hf-pitch-order')) / 20)

      rows.set(Math.round(top), { bottom: Math.max(bottom, row?.bottom ?? 0), line, top })
    }

    const inOrder = [...rows.values()].toSorted((a, b) => a.top - b.top)

    inOrder.slice(1).forEach((row, index) => {
      const above = inOrder[index]!

      ;(above.line === row.line ? within : between).push(row.top - above.bottom)
    })
  }

  if (within.length > 0) {
    await expect(Math.max(...within)).toBeLessThan(Math.min(...between))
    // No more than 0.75 rem between two rows of a line.
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)

    await expect(Math.max(...within)).toBeLessThanOrEqual(0.75 * rem + 1)
  }
}

/** The short lines that show between two lines of a formation, in the middle of their break. */
const dividersIn = (part: Element) =>
  [...part.querySelectorAll('.hf-match-pitch-break')]
    .filter((divider) => getComputedStyle(divider, '::before').borderTopStyle === 'solid')
    .map((divider) => {
      const box = divider.getBoundingClientRect()

      return new DOMRect(box.x + box.width / 3, box.y + box.height / 2 - 1, box.width / 3, 2)
    })

/**
 * Checks that on every pitch in the box no part of a player touches another player or a
 * separator, and that nothing of a player sticks out of the pitch.
 */
const expectPlayersApart = async (box: Element) => {
  const faults: string[] = []

  for (const field of box.querySelectorAll('.hf-match-pitch-field')) {
    const edge = field.getBoundingClientRect()
    const players = [...field.querySelectorAll('.hf-pitch-player')].map((player) => ({
      name: player.querySelector('.hf-visually-hidden')?.textContent?.split(',')[0] ?? '',
      shapes: shapesOf(player),
    }))

    const dividers = dividersIn(field).map((box) => ({ box, round: false }))

    players.forEach((player, index) => {
      const marks = [...field.querySelectorAll('.hf-pitch-player')[index]!.querySelectorAll('.hf-pitch-player-mark')]
      const signs = marks.map((mark) => ({
        box: mark.getBoundingClientRect(),
        round: !mark.classList.contains('hf-pitch-player-mark-count'),
      }))

      if (signs.some((sign, one) => signs.slice(one + 1).some((next) => reach(sign, next) > 0.5))) {
        faults.push(`${player.name} has marks over each other`)
      }

      if (player.shapes.some((shape) => dividers.some((divider) => reach(shape, divider) > 0.5))) {
        faults.push(`${player.name} touches a separator`)
      }

      if (
        player.shapes.some(
          ({ box: shape }) =>
            shape.left < edge.left - 0.5 ||
            shape.right > edge.right + 0.5 ||
            shape.top < edge.top - 0.5 ||
            shape.bottom > edge.bottom + 0.5,
        )
      ) {
        faults.push(`${player.name} sticks out`)
      }

      players.slice(index + 1).forEach((other) => {
        if (player.shapes.some((shape) => other.shapes.some((theirs) => reach(shape, theirs) > 0.5))) {
          faults.push(`${player.name} touches ${other.name}`)
        }
      })
    })
  }

  await expect(faults).toEqual([])
}

// Every player with all the marks and two numbers, so that neighbours in a line all have two.
const allWithGoals = (own: boolean): PitchPlayerData[] =>
  allMarks().map((one) => ({
    ...one,
    goals: [12, 18, 29, 34].map((minute, goal) => ({ minute, ownGoal: own && goal > 1 })),
  }))

// Every player with a page, ours and the opponent's: the disc and the name are one link.
const linked = (players: PitchPlayerData[]): PitchPlayerData[] =>
  players.map((one) => ({ ...one, name: { ...one.name, href: `/spelers/${one.name.surname.toLowerCase()}` } }))

/** The width of the first disc and of the first mark on the pitch in the box, in pixels. */
const sizesIn = (box: Element) => ({
  disc: box.querySelector('.hf-match-pitch-field .hf-pitch-player-disc')!.getBoundingClientRect().width,
  mark: box.querySelector('.hf-match-pitch-field .hf-pitch-player-mark')!.getBoundingClientRect().height,
})

/** Checks that every link to a player is at least 24 by 24 pixels and lies over no other. */
const expectLinksApart = async (box: Element) => {
  const links = [...box.querySelectorAll('.hf-match-pitch-field a')].map((link) => link.getBoundingClientRect())
  const small = links.filter(({ height, width }) => width < 24 || height < 24)
  const over = links.filter((link, index) =>
    links
      .slice(index + 1)
      .some(
        (other) =>
          Math.min(link.right, other.right) - Math.max(link.left, other.left) > 0.5 &&
          Math.min(link.bottom, other.bottom) - Math.max(link.top, other.top) > 0.5,
      ),
  )

  await expect({ over: over.length, small: small.length }).toEqual({ over: 0, small: 0 })
}

export const PlayersWithPages = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2', linked(theirPlayers())),
    ours: ours('5-3-2', linked(ourPlayers())),
  },
  decorators: [phone],
  name: 'Spelers met een pagina',
  parameters: {
    docs: {
      description: {
        story:
          'Een speler met een pagina is één link: de schijf en de naam samen. Alleen de naam is onderstreept, altijd, in de kleur van de tekst. Een speler zonder pagina blijft gewoon.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready
    await expect(canvasElement.querySelectorAll('.hf-match-pitch-field a')).toHaveLength(22)
    await expectLinksApart(canvasElement)
  },
})

// An upright pitch in a wide card, as on a small laptop or a tablet: larger discs and names.
export const MediumWidth = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2', linked(theirPlayers())),
    ours: ours('4-2-3-1', linked(ourPlayers())),
  },
  // A window narrower than the two columns of a page, where only the pitch decides the sizes.
  globals: { viewport: { value: 'mobile2' } },
  name: 'Een middelbreed veld: grotere schijven',
  play: async ({ canvasElement }) => {
    await document.fonts.ready
    const [phoneWide, medium] = [...canvasElement.querySelectorAll('[data-width]')]

    await expect(sizesIn(phoneWide!).disc).toBeCloseTo(36, 0)
    await expect(sizesIn(medium!).disc).toBeCloseTo(48, 0)
    // The marks are 1.15 rem at every width.
    await expect(sizesIn(phoneWide!).mark).toBeCloseTo(18.4, 0)
    await expect(sizesIn(medium!).mark).toBeCloseTo(18.4, 0)
    await expectPlayersApart(canvasElement)
    await expectLinksApart(canvasElement)
  },
  render: (args) => (
    <div className="hf-flow">
      <div data-width="phone" style={{ inlineSize: '20.25rem' }}>
        <MatchPitch {...args} />
      </div>
      <div data-width="medium" style={{ inlineSize: '36rem' }}>
        <MatchPitch {...args} />
      </div>
      {/* As wide as the pitch on a screen of 320 pixels, with five and six in a row. */}
      <div style={{ inlineSize: '15.875rem' }}>
        <MatchPitch {...args} ours={ours('5-3-2', linked(ourPlayers()))} />
        <MatchPitch {...args} ours={ours('6-3-1', linked(ourPlayers()))} />
      </div>
    </div>
  ),
})

export const PhoneAllMarks = meta.story({
  args: { headingLevel: 3, opponent: opponent('4-3-3', allWithGoals(true)), ours: ours('5-3-2', allWithGoals(true)) },
  name: 'Alle merken op een telefoon',
  parameters: {
    docs: {
      description: {
        story:
          'Bij elke speler alle merken. Eerst hoogstens vijf spelers in een linie, met doelpunten en eigen doelpunten en dan alleen met doelpunten; daarna zes en zeven in een linie, voor beide ploegen.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    await document.fonts.ready
    await expectPlayersApart(canvasElement.querySelector('[data-room]')!)
  },
  // As wide as the pitch in the card of a match on a phone of 390 pixels.
  render: (args) => (
    <div className="hf-flow" data-room style={{ inlineSize: '20.25rem' }}>
      <MatchPitch {...args} />
      <MatchPitch
        {...args}
        opponent={opponent('4-3-3', allWithGoals(false))}
        ours={ours('5-3-2', allWithGoals(false))}
      />
      <MatchPitch {...args} opponent={opponent('3-7', allMarks())} ours={ours('6-3-1', allMarks())} />
      <MatchPitch {...args} opponent={opponent('6-3-1', allMarks())} ours={ours('3-7', allMarks())} />
      <MatchPitch {...args} opponent={opponent('3-7', allWithGoals(false))} ours={ours('6-3-1', allWithGoals(false))} />
    </div>
  ),
})

export const HalfPitch = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent(null),
    ours: ours('4-3-3'),
  },
  decorators: [phone],
  name: 'Het halve veld van sc Heerenveen',
})

export const HalfPitchNarrow = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent(null),
    ours: ours('4-2-3-1'),
  },
  name: 'Het halve veld op een smalle plek',
  parameters: {
    docs: {
      description: {
        story:
          'Zoals bij grote letters op een telefoon: de formatie blijft op één regel, en staat onder de naam van de club als ze er niet naast past.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('[data-room]') ?? canvasElement
    const name = box.querySelector('.hf-match-pitch-team-club')?.getBoundingClientRect()
    const formation = box.querySelector('.hf-match-pitch-formation')

    // The ball of a goal is cut out of wider paths by a clip path, so only the icon itself
    // counts, not what is in it.
    await expectInside(box, '.hf-match-icon > *')
    await expect(formation?.getClientRects()).toHaveLength(1)
    await expect(formation?.getBoundingClientRect().top ?? 0).toBeGreaterThanOrEqual(name?.bottom ?? 0)
  },
  render: (args) => (
    <div data-room style={{ inlineSize: largeTextRoom }}>
      <MatchPitch {...args} />
    </div>
  ),
})

export const LargeText = meta.story({
  args: { headingLevel: 3, opponent: opponent('4-4-2', allMarks()), ours: ours('4-3-3', allMarks()) },
  name: 'Met grote tekst op een telefoon',
  parameters: {
    docs: {
      description: {
        story:
          'Past een linie van de formatie niet naast elkaar, zoals met grote tekst op een telefoon, dan loopt ze door op een volgende regel. Tussen twee linies staat dan een korte streep. Hier met alle merken bij elke speler.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const room = canvasElement.querySelector<HTMLElement>('[data-room]')!

    document.documentElement.style.fontSize = '200%'

    try {
      await document.fonts.ready
      await expectPlayersApart(room)
      // A short line between two lines of each team, the goalkeeper's included.
      await expect(dividersIn(room).length).toBeGreaterThan(0)
    } finally {
      document.documentElement.style.fontSize = ''
    }

    // On a pitch that is wide enough no short line stands between the lines. With normal text
    // no mark touches another one either, at these widths, upright and lying down.
    const narrow = room.style.inlineSize

    try {
      room.style.inlineSize = '24rem'
      await expect(dividersIn(room)).toEqual([])

      for (const width of ['22.375rem', '24rem', '42rem', '60rem']) {
        room.style.inlineSize = width
        await expectPlayersApart(room)
      }
    } finally {
      room.style.inlineSize = narrow
    }
  },
  render: (args) => (
    <div className="hf-flow" data-room style={{ inlineSize: largeTextRoom }}>
      <MatchPitch {...args} />
      <MatchPitch {...args} opponent={opponent('3-7', allMarks())} ours={ours('6-3-1', allMarks())} />
      <MatchPitch {...args} opponent={opponent(null)} ours={ours('4-1-2-1-2', allMarks())} />
    </div>
  ),
})

export const HalfPitchOpponent = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2'),
    ours: ours(null),
  },
  decorators: [phone],
  name: 'Het halve veld van alleen de tegenstander',
})

export const HalfPitchLyingDown = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2', theirPlayers().slice(0, 10)),
    ours: ours('4-2-3-1'),
  },
  name: 'Het halve veld liggend',
})

export const HalfPitchOpponentLyingDown = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2'),
    ours: ours(null),
  },
  name: 'Het halve veld van alleen de tegenstander liggend',
})

export const HalfPitchWithList = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent(null),
    ours: ours('4-3-3'),
  },
  name: 'Het halve veld met de lijst van een tegenstander zonder formatie',
})

export const WithNote = meta.story({
  args: {
    headingLevel: 3,
    note: <Text>De formatie is afgeleid uit de linie van de spelers en kan afwijken van wat er is gespeeld.</Text>,
    opponent: opponent(null),
    ours: ours('4-3-3'),
  },
  decorators: [phone],
  name: 'Een opmerking boven de lijst van een team zonder formatie',
})

export const PlacesUnknown = meta.story({
  args: {
    headingLevel: 3,
    opponent: { ...opponent('4-4-2'), placesUnknown: true },
    ours: { ...ours('4-3-3'), placesUnknown: true },
  },
  decorators: [phone],
  name: 'Plaatsen op het veld niet bekend',
})

export const ListWithGoalsAndCards = meta.story({
  args: {
    headingLevel: 3,
    ours: {
      ...ours(null),
      players: ourPlayers({
        6: {
          cards: [
            { kind: 'yellow-card', minute: 27 },
            { kind: 'yellow-red-card', minute: 80 },
          ],
        },
        9: { goals: [{ minute: 54, penalty: true }] },
        10: {
          cards: [{ kind: 'red-card', minute: null }],
          goals: [{ minute: 18 }, { minute: 29 }, { minute: 61 }, { minute: 90, stoppageMinutes: 2 }],
          name: { givenName: 'Okke', href: '#sjabloon', surname: 'Sjabloonstra-van Voorbeeldhuizen' },
          substitutedOffAt: 90,
        },
      }),
    },
  },
  decorators: [phone],
  name: 'De lijst met doelpunten en kaarten',
})

export const NoPitch = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent(null),
    ours: ours(null),
  },
  decorators: [phone],
  name: 'Geen enkel team',
})

export const WithSubstitutes = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent('4-4-2'),
    ours: ours('4-3-3'),
  },
  decorators: [phone],
  name: 'Met de wissels onder het veld',
  render: (args) => (
    <MatchPitch {...args}>
      <MatchSubstitutes.Group>
        <MatchSubstitutes
          headingLevel={3}
          ours
          substitutes={[
            {
              minute: 62,
              minutesPlayed: 28,
              name: { givenName: 'Gerrit', surname: 'Nepper' },
              playerOut: { givenName: 'Thijs', surname: 'Idzenga' },
              shirtNumber: 12,
            },
          ]}
          team="sc Heerenveen"
        />
        <MatchSubstitutes
          headingLevel={3}
          ours={false}
          substitutes={[
            {
              minute: 55,
              minutesPlayed: 35,
              name: { givenName: 'Kai', surname: 'Banklaan' },
              playerOut: { givenName: 'Teun', surname: 'Consectetur' },
              shirtNumber: 14,
            },
          ]}
          team="Testdorp FC"
        />
      </MatchSubstitutes.Group>
    </MatchPitch>
  ),
})

export const WithoutShirtNumbers = meta.story({
  args: {
    headingLevel: 3,
    opponent: opponent(
      '4-4-2',
      theirPlayers().map((one) => ({ ...one, shirtNumber: null })),
    ),
    ours: ours(
      '4-3-3',
      ourPlayers().map((one) => ({ ...one, shirtNumber: null })),
    ),
  },
  decorators: [phone],
  name: 'Zonder rugnummers, zoals in de oude opstellingen',
  render: (args) => (
    <MatchPitch {...args}>
      <MatchSubstitutes.Group>
        <MatchSubstitutes
          headingLevel={3}
          ours
          substitutes={[
            {
              minute: 62,
              minutesPlayed: 28,
              name: { givenName: 'Gerrit', surname: 'Nepper' },
              playerOut: { givenName: 'Thijs', surname: 'Idzenga' },
              shirtNumber: null,
            },
            {
              minute: 80,
              minutesPlayed: 10,
              name: { givenName: 'Ties', surname: 'Proefveld' },
              playerOut: { givenName: 'Luuk', surname: 'Schijn' },
              shirtNumber: null,
            },
          ]}
          team="sc Heerenveen"
        />
      </MatchSubstitutes.Group>
    </MatchPitch>
  ),
})

export const ExtraTime = meta.story({
  args: {
    extraTime: true,
    headingLevel: 3,
    opponent: opponent('4-4-2'),
    ours: ours(
      '4-3-3',
      ourPlayers({
        4: { minutesPlayed: 105, substitutedOffAt: 105 },
        8: { minutesPlayed: 120, substitutedOffAt: undefined },
      }),
    ),
  },
  decorators: [phone],
  name: 'Met verlenging',
})

const heading = <Heading level={2}>Opstelling</Heading>

/** A card of 696 pixels, as wide as the column beside the facts of a match. */
const wideCard = (Story: () => React.JSX.Element) => (
  <Card style={{ inlineSize: '43.5rem', maxInlineSize: '100%' }}>
    <Story />
  </Card>
)

// Surnames as wide as the longest of real squads, all made up, on the places with the least
// room: the attacking midfielders and the strikers.
const widePlayers = (): PitchPlayerData[] =>
  [
    'Demostra',
    'Sjabloonsma',
    'Wimmelsma',
    'Waddensma',
    'Maquettehof',
    'Kwelderman',
    'Testdorpsma',
    'Sjabloonman',
    'Couwenproef',
    'Monsterman',
    'Demorooster',
  ].map((surname, index) =>
    player(index + 1, surname, 'Sam', {
      captain: index === 0,
      ...(index % 3 === 1 ? { card: { kind: 'yellow-card', minute: 27 } } : {}),
      ...(index % 4 === 2 ? { goals: [{ minute: 12 }] } : {}),
      ...(index % 3 === 0 ? { minutesPlayed: 62, substitutedOffAt: 62 } : {}),
    }),
  )

/** Checks that no name under a player runs over more than one line. */
const expectNamesOnOneLine = async (box: Element) => {
  const broken = [...box.querySelectorAll('.hf-pitch-player-surname')]
    .filter((name) => name.getBoundingClientRect().height > 1.5 * Number.parseFloat(getComputedStyle(name).lineHeight))
    .map((name) => name.textContent)

  await expect(broken).toEqual([])
}

export const LyingDown = meta.story({
  args: {
    heading,
    headingLevel: 3,
    opponent: opponent('4-4-2'),
    ours: ours('4-2-3-1'),
  },
  decorators: [wideCard],
  name: 'Het veld liggend in een kaart',
  parameters: { ownCard: true },
})

export const LyingDownLongNames = meta.story({
  args: {
    heading,
    headingLevel: 3,
    opponent: opponent('4-2-3-1', widePlayers()),
    ours: ours('4-2-3-1', widePlayers()),
  },
  decorators: [wideCard],
  name: 'Liggend met lange namen',
  parameters: { ownCard: true },
  play: async ({ canvasElement }) => {
    await document.fonts.ready
    await expectPlayersApart(canvasElement)
    await expectNamesOnOneLine(canvasElement)
  },
  render: (args) => (
    <div className="hf-flow">
      <MatchPitch {...args} />
      <MatchPitch {...args} opponent={opponent('3-5-2', widePlayers())} ours={ours('3-5-2', widePlayers())} />
      <MatchPitch {...args} opponent={opponent('5-3-2', widePlayers())} ours={ours('5-3-2', widePlayers())} />
    </div>
  ),
})

export const HalfPitchInCard = meta.story({
  args: {
    heading,
    headingLevel: 3,
    opponent: opponent(null),
    ours: ours('4-4-2'),
  },
  decorators: [wideCard],
  name: 'Het halve veld in een kaart, met de wissels ernaast',
  parameters: { ownCard: true },
  render: (args) => (
    <MatchPitch {...args}>
      <MatchSubstitutes.Group>
        <MatchSubstitutes
          headingLevel={3}
          ours
          substitutes={[
            {
              minute: 62,
              minutesPlayed: 28,
              name: { givenName: 'Gerrit', surname: 'Nepper' },
              playerOut: { givenName: 'Thijs', surname: 'Idzenga' },
              shirtNumber: 12,
            },
          ]}
          team="sc Heerenveen"
        />
      </MatchSubstitutes.Group>
    </MatchPitch>
  ),
})

// A back line of five, with the longest names, on the narrowest phone.
const fiveInARow = (): PitchPlayerData[] =>
  storySurnames.map((surname, index) =>
    player(index + 1, surname, 'Test', index === 1 ? { captain: true, uitblinker: true } : {}),
  )

export const UitblinkerOnThePitch = meta.story({
  args: { headingLevel: 3, ours: ours('5-3-2', fiveInARow()) },
  decorators: [
    (Story: () => React.JSX.Element) => (
      <div style={{ inlineSize: '20rem', maxInlineSize: '100%' }}>
        <Story />
      </div>
    ),
  ],
  name: 'De uitblinker op het veld, met vijf op een rij',
  play: async ({ canvasElement }) => {
    await expectWholeWords(canvasElement, wholeWordParts)

    const names = [...canvasElement.querySelectorAll('.hf-match-pitch-field .hf-pitch-player-surname')].map((name) =>
      name.getBoundingClientRect(),
    )

    const overlapping = names.filter((first, index) =>
      names
        .slice(index + 1)
        .some(
          (second) =>
            first.right > second.left + 0.5 &&
            second.right > first.left + 0.5 &&
            first.bottom > second.top + 0.5 &&
            second.bottom > first.top + 0.5,
        ),
    )

    await expect(overlapping).toHaveLength(0)

    const marked = canvasElement.querySelector('.hf-pitch-player-marked')
    const mark = marked?.querySelector('svg')?.getBoundingClientRect()
    const word = marked?.querySelector('.hf-pitch-player-word')?.getBoundingClientRect()

    await expect(mark?.width).toBeCloseTo(20, 0)
    await expect((mark?.top ?? 0) < (word?.bottom ?? 0) && (mark?.bottom ?? 0) > (word?.top ?? 0)).toBe(true)
  },
})

export const UitblinkerInAList = meta.story({
  args: {
    headingLevel: 3,
    ours: { ...ours('4-2-3-1', ourPlayers({ 8: { uitblinker: true } })), placesUnknown: true },
  },
  decorators: [phone],
  name: 'De uitblinker in de lijst onder het veld',
})

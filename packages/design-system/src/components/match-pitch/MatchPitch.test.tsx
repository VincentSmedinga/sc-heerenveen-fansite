import { render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MatchPitch, type MatchPitchTeam } from './MatchPitch'
import { type PitchPlayerData } from './PitchPlayer'

const squad = (prefix: string, count = 11): PitchPlayerData[] =>
  Array.from({ length: count }, (_, index) => ({
    captain: index === 0,
    minutesPlayed: 90,
    name: { givenName: prefix, surname: `Speler${index + 1}` },
    shirtNumber: index + 1,
  }))

const team = (name: string, formation: null | string | undefined, count = 11): MatchPitchTeam => ({
  formation,
  name,
  players: squad(name.slice(0, 1), count),
})

const renderPitch = (ours: MatchPitchTeam, opponent: MatchPitchTeam) =>
  render(<MatchPitch headingLevel={3} opponent={opponent} ours={ours} />)

describe('MatchPitch', () => {
  it('fills the disc by the name and the discs on the pitch of an opponent with a colour', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), {
      ...team('Testdorp FC', '4-4-2'),
      colour: '#e30613',
    })
    const [own, other] = [...container.querySelectorAll<HTMLElement>('.hf-match-pitch-swatch')]

    expect(own?.classList.contains('hf-match-pitch-swatch-club')).toBe(false)
    expect(other?.style.getPropertyValue('--hf-club-colour')).toBe('#e30613')
    expect(container.querySelectorAll('.hf-match-pitch-field .hf-pitch-player-disc-club')).toHaveLength(11)
  })

  it('leaves the discs of an opponent without a colour open', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))

    expect(container.querySelector('.hf-match-pitch-swatch-club, .hf-pitch-player-disc-club')).toBeNull()
  })

  it('makes a list of eleven players for each team, named after the team and the formation', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-2-3-1'), team('Testdorp FC', '4-4-2'))
    const lists = container.querySelectorAll('.hf-match-pitch-field ol')

    expect([...lists].map((list) => list.getAttribute('aria-label'))).toEqual([
      'Opstelling sc Heerenveen, 4-2-3-1',
      'Opstelling Testdorp FC, 4-4-2',
    ])
    lists.forEach((list) => {
      expect(within(list as HTMLElement).getAllByRole('listitem')).toHaveLength(11)
    })
  })

  it('keeps the order of the formation in the list, goalkeeper first, with a sentence for each player', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))
    const first = container.querySelector('.hf-match-pitch-field ol')
    const sentences = [...(first?.querySelectorAll('.hf-visually-hidden') ?? [])].map((node) => node.textContent)

    expect(sentences[0]).toBe('s Speler1, rugnummer 1, aanvoerder, 90 minuten')
    expect(sentences[10]).toBe('s Speler11, rugnummer 11, 90 minuten')
  })

  it('shows each team above the pitch with its formation', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '3-5-2'))
    const names = container.querySelectorAll('.hf-match-pitch-team-name')

    expect(names[0]?.textContent).toBe('sc Heerenveen4-3-3')
    expect(names[1]?.textContent).toBe('Testdorp FC3-5-2')
    // The swatch stays with the name; the formation is a part of its own that can go under it.
    expect(names[0]?.querySelector('.hf-match-pitch-team-club .hf-match-pitch-swatch')).not.toBeNull()
    expect(names[0]?.querySelector('.hf-match-pitch-formation')?.textContent).toBe('4-3-3')
    expect(container.querySelector('.hf-match-pitch-swatch-ours')).not.toBeNull()
    expect(container.querySelectorAll('.hf-match-pitch-swatch')).toHaveLength(2)
  })

  it('draws the whole pitch when both teams are on it', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))

    expect(container.querySelector('.hf-match-pitch-field-half')).toBeNull()
    expect(container.querySelectorAll('.hf-match-pitch-team-name')).toHaveLength(2)
  })

  it.each([
    ['the opponent has no formation', team('sc Heerenveen', '4-3-3'), team('Testdorp FC', null)],
    ['the opponent has a formation that does not fit', team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-3')],
    ['the opponent has too few players', team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2', 10)],
  ])('draws the half of sc Heerenveen alone when %s', (_case, ours, opponent) => {
    const { container } = renderPitch(ours, opponent)
    const names = container.querySelectorAll('.hf-match-pitch-team-name')

    expect(container.querySelector('.hf-match-pitch-field')?.className).toContain('hf-match-pitch-field-ours')
    expect(container.querySelector('.hf-match-pitch-field')?.className).toContain('hf-match-pitch-field-half')
    expect(container.querySelectorAll('.hf-match-pitch-field ol')).toHaveLength(1)
    expect(names).toHaveLength(1)
    expect(names[0]?.textContent).toBe('sc Heerenveen4-3-3')
  })

  it.each([
    ['has no formation', team('sc Heerenveen', null)],
    ['has a formation that does not fit', team('sc Heerenveen', '4-3-3', 9)],
  ])('draws the half of the opponent alone when sc Heerenveen %s', (_case, ours) => {
    const { container } = renderPitch(ours, team('Testdorp FC', '4-4-2'))
    const names = container.querySelectorAll('.hf-match-pitch-team-name')

    expect(container.querySelector('.hf-match-pitch-field')?.className).toContain('hf-match-pitch-field-theirs')
    expect(container.querySelector('.hf-match-pitch-field')?.className).toContain('hf-match-pitch-field-half')
    expect(names).toHaveLength(1)
    expect(names[0]?.textContent).toBe('Testdorp FC4-4-2')
  })

  it('draws the half of sc Heerenveen when the opponent is left out', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={team('sc Heerenveen', '4-3-3')} />)

    expect(container.querySelector('.hf-match-pitch-field-ours.hf-match-pitch-field-half')).not.toBeNull()
  })

  it('draws no pitch when neither team is on it, and shows both lists', () => {
    const { container } = renderPitch(team('sc Heerenveen', null), team('Testdorp FC', '4-4-4'))

    expect(container.querySelector('.hf-match-pitch-field')).toBeNull()
    expect(container.querySelector('.hf-match-pitch-teams')).toBeNull()
    expect(container.querySelector('[aria-label="Uitleg van de merken"]')).toBeNull()
    expect(container.querySelector('details')).toBeNull()
    expect(container.querySelectorAll('.hf-match-pitch-roster-list li')).toHaveLength(22)
  })

  it('keeps the children when there is no pitch', () => {
    const { getByText } = render(
      <MatchPitch headingLevel={3} ours={team('sc Heerenveen', null)}>
        <p>Wissels</p>
      </MatchPitch>,
    )

    expect(getByText('Wissels')).not.toBeNull()
  })

  it('has no list and no disclosure when every team is on the pitch', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))

    expect(container.querySelector('.hf-match-pitch-rosters, details')).toBeNull()
    expect(container.querySelectorAll('li:not([aria-hidden="true"])').length).toBe(
      22 + container.querySelectorAll('.hf-match-pitch-legend > li').length,
    )
  })

  it('shows the sentence, the heading and the players of a team that is not on the pitch, in that order', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', null))
    const rosters = container.querySelectorAll('.hf-match-pitch-roster')
    const parts = [...(rosters[0]?.children ?? [])]

    expect(rosters).toHaveLength(1)
    expect(parts.map((part) => part.tagName)).toEqual(['P', 'H3', 'OL'])
    expect(parts[0]?.textContent).toContain('Testdorp FC')
    expect(parts[1]?.textContent).toBe('Testdorp FC')
    expect(parts[2]?.querySelectorAll('li')).toHaveLength(11)
    expect(within(rosters[0] as HTMLElement).getByText('aanvoerder')).not.toBeNull()
    expect(rosters[0]?.closest('details')).toBeNull()
  })

  it('draws all goals and cards behind a name in the list, and says them after the number and "aanvoerder"', () => {
    const listed = team('sc Heerenveen', null)
    const [first, ...rest] = listed.players
    const scorer = {
      ...first!,
      captain: true,
      card: { kind: 'yellow-card' as const, minute: 80 },
      cards: [
        { kind: 'yellow-card' as const, minute: 27 },
        { kind: 'yellow-card' as const, minute: 80 },
      ],
      goals: [{ minute: 18 }, { minute: 29 }, { minute: 54, penalty: true }, { minute: null, ownGoal: true }],
      name: { givenName: 'Jan', href: '/spelers/jan', surname: 'Jansen' },
      shirtNumber: 9,
    }
    const { container } = render(<MatchPitch headingLevel={3} ours={{ ...listed, players: [scorer, ...rest] }} />)
    const line = container.querySelector('.hf-match-pitch-roster-line')!

    expect(line.querySelector('.hf-visually-hidden')?.textContent).toBe(
      ', rugnummer 9, aanvoerder, doelpunt in minuut 18, doelpunt in minuut 29, strafschop in minuut 54, eigen doelpunt, gele kaart in minuut 27, gele kaart in minuut 80',
    )
    expect(line.querySelectorAll('.hf-match-mark')).toHaveLength(6)
    expect(line.querySelectorAll('.hf-match-mark svg')).toHaveLength(6)
    expect(line.querySelector('.hf-match-mark')?.closest('[aria-hidden]')).not.toBeNull()
    expect(line.querySelector('.hf-player-name-number')?.getAttribute('aria-hidden')).toBe('true')
    // Only the name is the link.
    expect(line.querySelector('a')?.textContent).toBe('Jan Jansen')
  })

  it('shows the heaviest card in the list when it is given no other', () => {
    const listed = team('sc Heerenveen', null)
    const [first, ...rest] = listed.players
    const { container } = render(
      <MatchPitch
        headingLevel={3}
        ours={{ ...listed, players: [{ ...first!, card: { kind: 'red-card', minute: 5 } }, ...rest] }}
      />,
    )

    expect(container.querySelectorAll('.hf-match-mark')).toHaveLength(1)
  })

  it('draws all goals and cards behind a name in the list, and says them after the number and "aanvoerder"', () => {
    const listed = team('sc Heerenveen', null)
    const [first, ...rest] = listed.players
    const scorer = {
      ...first!,
      captain: true,
      card: { kind: 'yellow-card' as const, minute: 80 },
      cards: [
        { kind: 'yellow-card' as const, minute: 27 },
        { kind: 'yellow-card' as const, minute: 80 },
      ],
      goals: [{ minute: 18 }, { minute: 29 }, { minute: 54, penalty: true }, { minute: null, ownGoal: true }],
      name: { givenName: 'Jan', href: '/spelers/jan', surname: 'Jansen' },
      shirtNumber: 9,
    }
    const { container } = render(<MatchPitch headingLevel={3} ours={{ ...listed, players: [scorer, ...rest] }} />)
    const line = container.querySelector('.hf-match-pitch-roster-line')!

    expect(line.querySelector('.hf-visually-hidden')?.textContent).toBe(
      ', rugnummer 9, aanvoerder, doelpunt in minuut 18, doelpunt in minuut 29, strafschop in minuut 54, eigen doelpunt, gele kaart in minuut 27, gele kaart in minuut 80',
    )
    expect(line.querySelectorAll('.hf-match-mark')).toHaveLength(6)
    expect(line.querySelectorAll('.hf-match-mark svg')).toHaveLength(6)
    expect(line.querySelector('.hf-match-mark')?.closest('[aria-hidden]')).not.toBeNull()
    expect(line.querySelector('.hf-player-name-number')?.getAttribute('aria-hidden')).toBe('true')
    // Only the name is the link.
    expect(line.querySelector('a')?.textContent).toBe('Jan Jansen')
  })

  it('shows the heaviest card in the list when it is given no other', () => {
    const listed = team('sc Heerenveen', null)
    const [first, ...rest] = listed.players
    const { container } = render(
      <MatchPitch
        headingLevel={3}
        ours={{ ...listed, players: [{ ...first!, card: { kind: 'red-card', minute: 5 } }, ...rest] }}
      />,
    )

    expect(container.querySelectorAll('.hf-match-mark')).toHaveLength(1)
  })

  it('puts the red arrow and the minute under the name of a starter who went off, and says it last', () => {
    const listed = team('sc Heerenveen', null)
    const [first, second, third, ...rest] = listed.players
    const { container } = render(
      <MatchPitch
        headingLevel={3}
        ours={{
          ...listed,
          players: [
            { ...first!, captain: true, goals: [{ minute: 3 }], substitutedOffAt: 74 },
            { ...second!, substitutedOffAt: null },
            third!,
            ...rest,
          ],
        }}
      />,
    )
    const lines = container.querySelectorAll('.hf-match-pitch-roster-line')
    const meta = lines[0]?.querySelector('.hf-player-name-meta')

    expect(lines[0]?.querySelector('.hf-visually-hidden')?.textContent).toMatch(
      /aanvoerder, doelpunt in minuut 3, eruit in minuut 74$/u,
    )
    expect(meta?.textContent).toBe('aanvoerder ·  74’')
    expect(meta?.querySelectorAll('svg')).toHaveLength(1)
    expect(container.textContent).not.toContain('eruit 74’')
    expect(lines[1]?.querySelector('.hf-visually-hidden')?.textContent).toMatch(/eruit$/u)
    expect(lines[1]?.querySelector('.hf-player-name-meta')?.textContent?.trim()).toBe('')
    expect(lines[2]?.querySelector('.hf-player-name-meta')).toBeNull()
  })

  it('lists a team whose places are not known, with its formation, and draws no pitch', () => {
    const { container } = render(
      <MatchPitch headingLevel={3} ours={{ ...team('sc Heerenveen', '4-3-3'), placesUnknown: true }} />,
    )

    expect(container.querySelector('.hf-match-pitch-field')).toBeNull()
    expect(container.querySelectorAll('.hf-match-pitch-roster-list li')).toHaveLength(11)
    expect(container.querySelector('.hf-match-pitch-roster-formation')?.textContent).toContain('4-3-3')
    expect(container.textContent).toContain('Waar de spelers van sc Heerenveen op het veld stonden, weten we niet')
  })

  it('says under the pitch that the formation is not known, for a team that has none', () => {
    const { container, getByText } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', ''))

    expect(
      getByText('Van Testdorp FC hebben we de formatie niet; de spelers staan in de lijst hieronder.').tagName,
    ).toBe('P')
    expect(container.textContent).not.toContain('past de formatie niet')
  })

  it('says under the pitch that the formation does not fit, for a team whose formation does not fit its players', () => {
    const { container, getByText } = renderPitch(team('sc Heerenveen', '4-3-3', 10), team('Testdorp FC', '4-4-2'))

    expect(
      getByText('Voor sc Heerenveen past de formatie niet bij de spelers; de lijst hieronder toont de opstelling.')
        .tagName,
    ).toBe('P')
    expect(container.textContent).not.toContain('hebben we de formatie niet')
  })

  it('gives each team that is not on the pitch a sentence of its own', () => {
    const { container } = renderPitch(team('sc Heerenveen', null), team('Testdorp FC', 'x'))
    const notes = [...container.querySelectorAll('.hf-match-pitch-note')].map((note) => note.textContent)

    expect(notes).toEqual([
      'Van sc Heerenveen hebben we de formatie niet; de spelers staan in de lijst hieronder.',
      'Voor Testdorp FC past de formatie niet bij de spelers; de lijst hieronder toont de opstelling.',
    ])
  })

  it('says nothing about a team that is not given', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={team('sc Heerenveen', '4-3-3')} />)

    expect(container.querySelector('.hf-match-pitch-note')).toBeNull()
  })

  it('shows the name of every player on the pitch, whole, also with five in a row or five rows', () => {
    const { container } = renderPitch(team('sc Heerenveen', '3-5-2'), team('Testdorp FC', '4-1-2-1-2'))
    const names = [...container.querySelectorAll('.hf-match-pitch-field .hf-pitch-player-surname')]

    const eleven = Array.from({ length: 11 }, (_, index) => `Speler${index + 1}`)

    expect(names.map((name) => name.textContent)).toEqual([...eleven, ...eleven])
    expect(container.querySelector('.hf-match-pitch-note')).toBeNull()
    expect(container.textContent).not.toContain('passen de namen niet')
  })

  it('makes the pitch crowded, with smaller discs, for five in a row and for five rows', () => {
    const calm = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))
    const row = renderPitch(team('sc Heerenveen', '3-5-2'), team('Testdorp FC', '4-4-2'))
    const rows = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-1-2-1-2'))

    expect(calm.container.querySelector('.hf-match-pitch-crowded')).toBeNull()
    expect(row.container.querySelector('.hf-match-pitch-crowded')).not.toBeNull()
    expect(rows.container.querySelector('.hf-match-pitch-crowded')).not.toBeNull()
  })

  it('marks a pitch with five or more in a row, but not one with only five rows', () => {
    const rows = renderPitch(team('sc Heerenveen', '4-1-2-1-2'), team('Testdorp FC', '4-4-2'))
    const theirFive = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '5-3-2'))

    expect(rows.container.querySelector('.hf-match-pitch-five')).toBeNull()
    expect(theirFive.container.querySelector('.hf-match-pitch-five')).not.toBeNull()
  })

  it('gives each player a line and columns for a pitch too narrow for the formations', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))
    const keeper = container.querySelector<HTMLElement>('.hf-match-pitch-team-ours .hf-pitch-player')!

    expect(keeper.style.getPropertyValue('--hf-pitch-narrow-row')).toBe('7')
    expect(keeper.style.getPropertyValue('--hf-pitch-narrow-column')).toBe('2 / span 2')
    expect(keeper.style.getPropertyValue('--hf-pitch-narrow-row-end')).toBe('0')
  })

  it('has a separator under each row but the last, hidden from a screen reader', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))
    const lines = [...container.querySelectorAll('.hf-match-pitch-team')].map((list) =>
      [...list.querySelectorAll<HTMLElement>('.hf-match-pitch-divider')]
        .map((divider) => Number(divider.style.getPropertyValue('--hf-pitch-narrow-row')))
        .toSorted((a, b) => a - b),
    )

    expect(lines).toEqual([
      [2, 4, 6],
      [1, 3, 5],
    ])
    expect(container.querySelectorAll('.hf-match-pitch-divider:not([aria-hidden="true"])')).toHaveLength(0)
    const ours = within(container).getByRole('list', { name: 'Opstelling sc Heerenveen, 4-3-3' })

    expect(within(ours).getAllByRole('listitem')).toHaveLength(11)
  })

  it('marks a pitch with six or more in a row, of either team, as packed too', () => {
    const five = renderPitch(team('sc Heerenveen', '3-5-2'), team('Testdorp FC', '4-4-2'))
    const six = renderPitch(team('sc Heerenveen', '6-3-1'), team('Testdorp FC', '4-4-2'))
    const theirSeven = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '2-7-1'))

    expect(five.container.querySelector('.hf-match-pitch-packed')).toBeNull()
    expect(six.container.querySelector('.hf-match-pitch-crowded.hf-match-pitch-packed')).not.toBeNull()
    expect(theirSeven.container.querySelector('.hf-match-pitch-crowded.hf-match-pitch-packed')).not.toBeNull()
  })

  it('gives the grid of each team its tracks and each player a place in it', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))
    const [own, other] = [...container.querySelectorAll<HTMLElement>('.hf-match-pitch-team')]
    const keeper = own?.querySelector<HTMLElement>('li')

    expect(own?.classList.contains('hf-match-pitch-team-ours')).toBe(true)
    expect(other?.classList.contains('hf-match-pitch-team-theirs')).toBe(true)
    expect(own?.style.getPropertyValue('--hf-pitch-portrait-rows')).toContain('repeat(3, ')
    expect(other?.style.getPropertyValue('--hf-pitch-landscape-rows')).toContain('repeat(4, ')
    expect(keeper?.style.getPropertyValue('--hf-pitch-portrait-row')).toBe('5')
    expect(keeper?.style.getPropertyValue('--hf-pitch-portrait-x')).toBe('50%')
    expect(keeper?.style.getPropertyValue('--hf-pitch-landscape-row')).toBe('2 / span 12')
  })

  it('marks the players of the attack of a team', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))
    const attacks = [...container.querySelectorAll('.hf-match-pitch-team')].map(
      (list) => list.querySelectorAll(':scope > .hf-match-pitch-attack').length,
    )

    expect(attacks).toEqual([3, 2])
  })

  it('explains the marks under the pitch, above the list of a team that is not on it', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', null))
    const legend = container.querySelector('[aria-label="Uitleg van de merken"]')
    const children = [...(container.querySelector('.hf-match-pitch')?.children ?? [])]

    expect(legend?.textContent).toContain('Rugnummer')
    expect(legend?.textContent).toContain('Ring: minuten gespeeld')
    expect(legend?.textContent).toContain('Doelpunt')
    expect(legend?.textContent).toContain('Kaart')
    expect(legend?.textContent).toContain('Eruit gewisseld')
    expect(legend?.textContent).toContain('Aanvoerder')
    expect(children.indexOf(legend as Element)).toBeLessThan(
      children.indexOf(container.querySelector('.hf-match-pitch-rosters') as Element),
    )
  })

  it('keeps the link to the page of a player in the list, and none on the pitch', () => {
    const linked = (name: string, formation: null | string): MatchPitchTeam => {
      const base = team(name, formation)

      return {
        ...base,
        players: base.players.map((player) => ({ ...player, name: { ...player.name, href: '/spelers/test' } })),
      }
    }
    const { container } = renderPitch(linked('sc Heerenveen', '4-3-3'), linked('Testdorp FC', null))

    expect(container.querySelector('.hf-match-pitch-field a')).toBeNull()
    expect(container.querySelectorAll('.hf-match-pitch-roster-list a')).toHaveLength(11)
  })

  it('gives a list of each team that is not on the pitch, with the formation in its heading', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3', 10), team('Testdorp FC', null))
    const headings = [...container.querySelectorAll('h3')].map((heading) => heading.textContent)

    expect(headings).toEqual(['sc Heerenveen · 4-3-3', 'Testdorp FC'])
    expect(container.querySelectorAll('.hf-match-pitch-roster-list li')).toHaveLength(21)
  })

  it('puts a team without shirt numbers on the pitch, with no figure and no column in the list', () => {
    const blank = (one: MatchPitchTeam): MatchPitchTeam => ({
      ...one,
      players: one.players.map((player) => ({ ...player, shirtNumber: null })),
    })
    const { container } = renderPitch(blank(team('sc Heerenveen', '4-3-3')), team('Testdorp FC', '4-4-2'))
    const sentences = [
      ...container.querySelectorAll('.hf-match-pitch-field ol')[0]!.querySelectorAll('.hf-visually-hidden'),
    ]
    const without = renderPitch(blank(team('sc Heerenveen', null)), team('Testdorp FC', null))
    const rosters = without.container.querySelectorAll('.hf-match-pitch-roster')

    expect(sentences[0]?.textContent).toBe('s Speler1, aanvoerder, 90 minuten')
    expect(container.querySelectorAll('.hf-match-pitch-team')[0]?.querySelectorAll('.hf-pitch-player')).toHaveLength(11)
    expect(rosters[0]?.querySelector('.hf-player-name-number')).toBeNull()
    expect(rosters[1]?.querySelector('.hf-player-name-number')).not.toBeNull()
    expect(container.textContent).not.toContain('null')
  })

  it('puts only sc Heerenveen on the pitch when the opponent is left out, without a word about him', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={team('sc Heerenveen', '4-3-3')} />)

    expect(container.querySelectorAll('.hf-match-pitch-field ol')).toHaveLength(1)
    expect(container.querySelectorAll('.hf-match-pitch-team-name')).toHaveLength(1)
    expect(container.querySelector('.hf-match-pitch-note, .hf-match-pitch-rosters')).toBeNull()
  })

  /** The classes, or the text, of what stands in the pitch and in the wrapper of a half. */
  const partsOf = (container: HTMLElement) =>
    [...container.querySelector('.hf-match-pitch')!.children].flatMap((child) =>
      child.classList.contains('hf-match-pitch-one') ? [...child.children] : [child],
    )

  it('puts what stands beside a half pitch after the explanation of the marks, before the lists', () => {
    const { container } = render(
      <MatchPitch headingLevel={3} opponent={team('Testdorp FC', null)} ours={team('sc Heerenveen', '4-3-3')}>
        <p>Wissels</p>
      </MatchPitch>,
    )
    const children = partsOf(container)

    expect(children.at(-1)?.classList.contains('hf-match-pitch-rosters')).toBe(true)
    expect(children.at(-2)?.textContent).toBe('Wissels')
    expect(children.at(-3)?.classList.contains('hf-match-pitch-legend')).toBe(true)
  })

  it('puts its children under the explanation of the marks of a whole pitch', () => {
    const { container } = render(
      <MatchPitch headingLevel={3} opponent={team('Testdorp FC', '4-4-2')} ours={team('sc Heerenveen', '4-3-3')}>
        <p>Wissels</p>
      </MatchPitch>,
    )
    const children = [...container.querySelector('.hf-match-pitch')!.children]

    expect(children.at(-1)?.textContent).toBe('Wissels')
    expect(children.at(-2)?.classList.contains('hf-match-pitch-legend')).toBe(true)
    expect(container.querySelector('.hf-match-pitch-one, .hf-match-pitch-beside')).toBeNull()
  })

  it('marks a half pitch, and holds what stands beside it together', () => {
    const { container } = render(
      <MatchPitch headingLevel={3} ours={team('sc Heerenveen', '4-3-3')}>
        <p>Wissels</p>
      </MatchPitch>,
    )

    expect(container.querySelector('.hf-match-pitch > .hf-match-pitch-one > .hf-match-pitch-field-half')).not.toBeNull()
    expect(container.querySelector('.hf-match-pitch-beside')?.textContent).toBe('Wissels')
  })

  it('puts the heading of the card on the line of the teams, before them', () => {
    const { container } = render(
      <MatchPitch
        heading={<h2>Opstelling</h2>}
        headingLevel={3}
        opponent={team('Testdorp FC', '4-4-2')}
        ours={team('sc Heerenveen', '4-3-3')}
      />,
    )
    const header = container.querySelector('.hf-match-pitch-header')!

    expect(header.children[0]?.textContent).toBe('Opstelling')
    expect(header.children[1]?.classList.contains('hf-match-pitch-teams')).toBe(true)
  })

  it('keeps the heading when no team is on the pitch', () => {
    const { container } = render(
      <MatchPitch
        heading={<h2>Opstelling</h2>}
        headingLevel={3}
        opponent={team('Testdorp FC', null)}
        ours={team('sc Heerenveen', null)}
      />,
    )

    expect(container.querySelector('.hf-match-pitch-header h2')?.textContent).toBe('Opstelling')
    expect(container.querySelector('.hf-match-pitch-teams')).toBeNull()
  })

  it('adds no header without a heading', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))

    expect(container.querySelector('.hf-match-pitch-header')).toBeNull()
  })

  it('marks the player who stands a line lower when two long names are level', () => {
    const long = team('sc Heerenveen', '4-2-3-1')
    const players = long.players.map((player, index) =>
      index === 8 || index === 10 ? { ...player, name: { surname: 'Voorbeeldstra' } } : player,
    )
    const { container } = renderPitch({ ...long, players }, team('Testdorp FC', '4-4-2'))
    const lowered = container.querySelectorAll('.hf-match-pitch-lowered')

    expect(lowered).toHaveLength(1)
    expect(lowered[0]?.textContent).toContain('Voorbeeldstra')
  })

  it('puts its note under the explanation of the marks and above the list of a team that is not on it', () => {
    const { container } = render(
      <MatchPitch
        headingLevel={3}
        note={<p>Een opmerking</p>}
        opponent={team('Testdorp FC', null)}
        ours={team('sc Heerenveen', '4-3-3')}
      >
        <p>Wissels</p>
      </MatchPitch>,
    )
    const children = partsOf(container)

    expect(children.at(-4)?.classList.contains('hf-match-pitch-legend')).toBe(true)
    expect(children.at(-3)?.textContent).toBe('Wissels')
    expect(children.at(-2)?.textContent).toBe('Een opmerking')
    expect(children.at(-1)?.classList.contains('hf-match-pitch-rosters')).toBe(true)
  })

  it('puts the heading of a team that is not on the pitch at the level it is given', () => {
    const { container } = render(
      <MatchPitch headingLevel={2} opponent={team('Testdorp FC', null)} ours={team('sc Heerenveen', null)} />,
    )

    expect(container.querySelectorAll('.hf-match-pitch-roster h2')).toHaveLength(2)
  })

  it('has no controls of its own on the pitch', () => {
    const { container } = renderPitch(team('sc Heerenveen', '4-3-3'), team('Testdorp FC', '4-4-2'))

    expect(
      container.querySelector(
        '.hf-match-pitch-field button, .hf-match-pitch-field a, .hf-match-pitch-field [tabindex]',
      ),
    ).toBeNull()
  })

  it('runs the rings to 120 minutes in extra time', () => {
    const ours = team('sc Heerenveen', '4-3-3')
    const long: MatchPitchTeam = {
      ...ours,
      players: ours.players.map((player, index) =>
        index === 1 ? { ...player, minutesFrom: 90, minutesPlayed: 30 } : player,
      ),
    }
    const { container } = render(
      <MatchPitch extraTime headingLevel={3} opponent={team('Testdorp FC', '4-4-2')} ours={long} />,
    )
    const ring = container.querySelectorAll<HTMLElement>('.hf-pitch-player-ring')[1]

    expect(ring?.style.getPropertyValue('--hf-ring-start')).toBe('270deg')
    expect(ring?.style.getPropertyValue('--hf-ring-length')).toBe('90deg')
  })
})

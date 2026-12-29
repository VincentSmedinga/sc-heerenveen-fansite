import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { MatchSubstitutes } from '../match-substitutes/MatchSubstitutes'
import { MatchPitch, type MatchPitchTeam } from './MatchPitch'
import { loweredSpots, markLetters } from './pitch-layout'
import { PitchPlayer, type PitchPlayerData } from './PitchPlayer'

const squad = (uitblinker?: number): PitchPlayerData[] =>
  Array.from({ length: 11 }, (_, index) => ({
    minutesPlayed: 90,
    name: { givenName: 'Test', surname: index === 1 ? 'Van der Demo' : `Speler${index + 1}` },
    shirtNumber: index + 1,
    ...(index === uitblinker ? { uitblinker: true } : {}),
  }))

const ours = (uitblinker?: number, formation: null | string = '4-3-3'): MatchPitchTeam => ({
  formation,
  name: 'sc Heerenveen',
  players: squad(uitblinker),
})

const substitute = {
  minute: 70,
  minutesPlayed: 20,
  name: { givenName: 'Test', surname: 'Invaller' },
  playerOut: { surname: 'Speler' },
  shirtNumber: 14,
  uitblinker: true,
}

const legend = (container: HTMLElement) => container.querySelector('.hf-match-pitch-legend')

describe('the Uitblinker in the line-up', () => {
  it('has the mark after the last word of the name under the disc, and the word in the sentence', () => {
    const { container } = render(
      <ul>
        <PitchPlayer {...squad(1)[1]!} captain ours />
      </ul>,
    )
    const marked = container.querySelector('.hf-pitch-player-marked')

    expect(marked?.querySelector('svg.hf-winner-mark-small')?.getAttribute('aria-hidden')).toBe('true')
    expect(marked?.textContent).toBe('Van der Demo')
    expect(marked?.lastElementChild?.tagName).toBe('svg')
    expect(marked?.closest('.hf-pitch-player-disc')).toBeNull()
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toContain('rugnummer 2, uitblinker, aanvoerder')
  })

  it('keeps the other words of the name before the box with the mark', () => {
    const { container } = render(
      <ul>
        <PitchPlayer {...squad()[0]!} name={{ surname: 'Demo Testdorp' }} ours uitblinker />
      </ul>,
    )

    expect(container.querySelector('.hf-pitch-player-marked')?.textContent).toBe('Testdorp')
    expect(container.querySelector('.hf-pitch-player-surname')?.textContent).toBe('Demo Testdorp')
  })

  it('has the mark and the entry in the explanation for a player on the pitch', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={ours(3)} />)

    expect(container.querySelectorAll('.hf-match-pitch-field .hf-winner-mark')).toHaveLength(1)
    expect(legend(container)?.textContent).toContain('Uitblinker')
  })

  it('has no mark and no entry without an Uitblinker', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={ours()} />)

    expect(container.querySelector('.hf-winner-mark')).toBeNull()
    expect(legend(container)?.textContent).not.toContain('Uitblinker')
    expect(container.textContent).not.toContain('uitblinker')
  })

  it('has no entry for an Uitblinker who is only among the substitutes', () => {
    const { container } = render(
      <MatchPitch headingLevel={3} ours={ours()}>
        <MatchSubstitutes headingLevel={3} ours substitutes={[substitute]} team="sc Heerenveen" />
      </MatchPitch>,
    )

    expect(container.querySelectorAll('.hf-winner-mark')).toHaveLength(1)
    expect(legend(container)?.textContent).not.toContain('Uitblinker')
  })

  it('has the mark and the word behind the name in the list of a team that is not on the pitch, and no explanation', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={ours(1, null)} />)
    const line = container.querySelectorAll('.hf-match-pitch-roster-line')[1]!
    const label = line.querySelector('.hf-winner-word')

    expect(label?.textContent?.trim()).toBe('uitblinker')
    expect(label?.querySelector('svg.hf-winner-mark')?.getAttribute('aria-hidden')).toBe('true')
    expect(label?.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(line.querySelector('.hf-player-name')?.textContent).toBe('Test Van der Demo')
    expect(line.querySelector('.hf-player-name')!.compareDocumentPosition(label!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
    expect(line.querySelector('.hf-visually-hidden')?.textContent).toContain('rugnummer 2, uitblinker')
    expect(legend(container)).toBeNull()
  })

  it('has the word before the goals in the list', () => {
    const team = ours(1, null)
    const players = team.players.map((player, index) => (index === 1 ? { ...player, goals: [{ minute: 12 }] } : player))
    const { container } = render(<MatchPitch headingLevel={3} ours={{ ...team, players }} />)
    const line = container.querySelectorAll('.hf-match-pitch-roster-line')[1]!

    expect([...line.querySelectorAll('.hf-match-mark, .hf-winner-word')].map((item) => item.className)).toEqual([
      'hf-meta hf-winner-word',
      'hf-meta hf-match-mark',
    ])
  })

  it('has no explanation for a team that is not on the pitch', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={ours(undefined, null)} />)

    expect(legend(container)).toBeNull()
  })

  it('has the mark and the word behind the name of a substitute, and the word in his sentence', () => {
    const { container } = render(
      <MatchSubstitutes headingLevel={3} ours substitutes={[substitute]} team="sc Heerenveen" />,
    )
    const label = container.querySelector('.hf-match-substitutes-title .hf-winner-word')

    expect(label?.textContent?.trim()).toBe('uitblinker')
    expect(container.querySelector('.hf-player-name')!.compareDocumentPosition(label!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toBe(
      'Test Invaller, rugnummer 14, uitblinker, erin in minuut 70 voor Speler',
    )
  })

  it('counts the room of the mark where names stand beside each other on a lying pitch', () => {
    // An attacking midfielder and the striker, too short to touch without the mark.
    const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'Voorbeeld', 'J', 'Testnaam']
    const marked = names.map((name, index) => (index === 10 ? `${name}${markLetters}` : name))

    expect(loweredSpots('4-2-3-1', marked).size).toBeGreaterThan(loweredSpots('4-2-3-1', names).size)
  })

  it('stands a marked name a line lower where only the mark makes it touch its neighbour', () => {
    // As in the test above: the attacking midfielder and the striker of a 4-2-3-1.
    const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'Voorbeeld', 'J', 'Testnaam']
    const pitch = (marked: boolean) =>
      render(
        <MatchPitch
          headingLevel={3}
          ours={{
            ...ours(undefined, '4-2-3-1'),
            players: squad(marked ? 10 : undefined).map((player, index) => ({
              ...player,
              name: { surname: names[index]! },
            })),
          }}
        />,
      ).container.querySelectorAll('.hf-match-pitch-lowered').length

    expect(pitch(false)).toBe(0)
    expect(pitch(true)).toBe(1)
  })

  it('has the mark in one box with the last word, and the word in one piece', () => {
    const css = readFileSync(join(import.meta.dirname, 'pitch-player.css'), 'utf8')

    expect(css).toMatch(/\.hf-pitch-player-marked \{[^}]*display: inline-flex;/)
    expect(readFileSync(join(import.meta.dirname, '../winner/winner.css'), 'utf8')).toMatch(
      /\.hf-winner-word \{[^}]*white-space: nowrap;/,
    )
  })
})

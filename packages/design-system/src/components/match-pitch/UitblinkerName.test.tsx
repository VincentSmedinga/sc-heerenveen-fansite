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

const legend = (container: HTMLElement) => container.querySelector('.hf-match-pitch-legend')

describe('the Uitblinker in the line-up', () => {
  it('has the mark before the first word of the name under the disc, and the word in the sentence', () => {
    const { container } = render(
      <ul>
        <PitchPlayer {...squad(1)[1]!} captain ours />
      </ul>,
    )
    const marked = container.querySelector('.hf-pitch-player-marked')

    expect(marked?.querySelector('svg.hf-winner-mark-small')?.getAttribute('aria-hidden')).toBe('true')
    expect(marked?.textContent).toBe('Van der Demo')
    expect(marked?.closest('.hf-pitch-player-disc')).toBeNull()
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toContain('rugnummer 2, uitblinker, aanvoerder')
  })

  it('keeps the other words of the name after the box with the mark', () => {
    const { container } = render(
      <ul>
        <PitchPlayer {...squad()[0]!} name={{ surname: 'Demo Testdorp' }} ours uitblinker />
      </ul>,
    )

    expect(container.querySelector('.hf-pitch-player-marked')?.textContent).toBe('Demo')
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

  it('has the entry for an Uitblinker among the substitutes', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={ours()} uitblinkerAmongSubstitutes />)

    expect(legend(container)?.textContent).toContain('Uitblinker')
  })

  it('has the mark in the list of a team that is not on the pitch, and only that entry to explain it', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={ours(1, null)} />)
    const line = container.querySelectorAll('.hf-match-pitch-roster-line')[1]!

    expect(line.querySelector('.hf-uitblinker-name > svg.hf-winner-mark')).not.toBeNull()
    expect(line.textContent).toContain('rugnummer 2, uitblinker')
    expect([...legend(container)!.querySelectorAll('li')].map((item) => item.textContent?.trim())).toEqual([
      'Uitblinker',
    ])
  })

  it('has no explanation for a team that is not on the pitch without an Uitblinker', () => {
    const { container } = render(<MatchPitch headingLevel={3} ours={ours(undefined, null)} />)

    expect(legend(container)).toBeNull()
  })

  it('has the mark before the name of a substitute and the word in his sentence', () => {
    const { container } = render(
      <MatchSubstitutes
        headingLevel={3}
        ours
        substitutes={[
          {
            minute: 70,
            minutesPlayed: 20,
            name: { givenName: 'Test', surname: 'Invaller' },
            playerOut: { surname: 'Speler' },
            shirtNumber: 14,
            uitblinker: true,
          },
        ]}
        team="sc Heerenveen"
      />,
    )

    expect(container.querySelector('.hf-uitblinker-name > svg.hf-winner-mark')).not.toBeNull()
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toBe(
      'Test Invaller, rugnummer 14, uitblinker, erin in minuut 70 voor Speler',
    )
  })

  it('counts the room of the mark where names stand beside each other on a lying pitch', () => {
    // An attacking midfielder and the striker, too short to touch without the mark.
    const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'Voorbeeld', 'J', 'Testnaam']
    const marked = names.map((name, index) => (index === 10 ? `${markLetters}${name}` : name))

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

  it('has a mark of 1.25rem beside the name, in one box with the first word', () => {
    const css = readFileSync(join(import.meta.dirname, 'pitch-player.css'), 'utf8')

    expect(css).toMatch(/\.hf-pitch-player-marked \{[^}]*display: inline-flex;/)
    expect(css).toContain('--hf-uitblinker-room: 1.5rem;')
    expect(css).toContain('padding-inline-start: var(--hf-uitblinker-room);')
  })
})

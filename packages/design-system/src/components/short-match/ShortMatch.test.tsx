import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ShortMatch } from './ShortMatch'

const textOf = (container: HTMLElement) => container.textContent.replaceAll(/\s+/gu, ' ')

describe('ShortMatch', () => {
  it('says the opponent, thuis and the result from our side first for a match at home', () => {
    const { container } = render(<ShortMatch goalsAgainst={0} goalsFor={2} home opponent="Excelsior" />)

    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('2–0')
    expect(textOf(container)).toContain('Excelsior thuis 2–0')
  })

  it('puts the goals of the opponent first for a match away, as the home club is named first', () => {
    const { container } = render(<ShortMatch goalsAgainst={4} goalsFor={3} home={false} opponent="Ajax" />)

    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('4–3')
    expect(textOf(container)).toContain('Ajax uit 4–3')
  })

  it('says the stadium between brackets on neutral ground, the order stays that of the source', () => {
    const { container } = render(
      <ShortMatch goalsAgainst={0} goalsFor={1} home={false} neutral opponent="FC Twente" stadium="Teststadion" />,
    )

    expect(textOf(container)).toContain('FC Twente (Teststadion) 0–1')
    expect(textOf(container)).not.toMatch(/neutra|thuis|\buit\b/u)
    // A screen reader hears what is on the screen: nothing but the result has words of its own.
    expect(container.querySelectorAll('.hf-visually-hidden')).toHaveLength(1)
  })

  it('says only the opponent on neutral ground when we do not know the stadium', () => {
    const { container } = render(<ShortMatch goalsAgainst={4} goalsFor={2} home neutral opponent="Roda JC" />)

    expect(textOf(container)).toContain('Roda JC 2–4')
    expect(textOf(container)).not.toMatch(/\(|neutra|thuis/u)
  })

  it('says no stadium for a match at home or away', () => {
    const { container } = render(<ShortMatch goalsAgainst={0} goalsFor={2} home opponent="Ajax" stadium="De Kuip" />)

    expect(textOf(container)).toContain('Ajax thuis 2–0')
  })

  it.each([
    [2, 0, 'win', 'gewonnen'],
    [1, 1, 'draw', 'gelijkgespeeld'],
    [0, 3, 'loss', 'verloren'],
  ])('colours %i–%i as %s and says it in words for a screen reader', (goalsFor, goalsAgainst, outcome, word) => {
    const { container } = render(
      <ShortMatch goalsAgainst={goalsAgainst} goalsFor={goalsFor} home opponent="Testclub" />,
    )

    expect(container.querySelector(`.hf-short-match-result.hf-short-match-${outcome}`)).not.toBeNull()
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toBe(
      `, ${goalsFor} tegen ${goalsAgainst}, ${word}`,
    )
  })

  it('follows the shoot-out for the outcome and says the penalties to a screen reader, home club first', () => {
    const { container } = render(
      <ShortMatch
        goalsAgainst={1}
        goalsFor={1}
        home={false}
        opponent="Testclub"
        penaltiesAgainst={5}
        penaltiesFor={4}
      />,
    )

    expect(container.querySelector('.hf-short-match-result.hf-short-match-loss')).not.toBeNull()
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('1–1')
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toBe(
      ', 1 tegen 1, na strafschoppen 5 tegen 4, verloren',
    )
    // For the eye too, so the colour is not the only sign; hidden from a screen reader.
    const shootOut = container.querySelector('.hf-short-match-shoot-out')

    expect(shootOut?.textContent).toBe('(5–4\u00a0n.s.)')
    expect(shootOut?.getAttribute('aria-hidden')).toBe('true')
  })

  it('says n.v. after extra time and tells a screen reader na verlenging', () => {
    const { container } = render(
      <ShortMatch extraTime goalsAgainst={2} goalsFor={3} home={false} opponent="Testclub" />,
    )

    expect(container.querySelector('.hf-short-match-extra-time')?.textContent).toBe('\u00a0n.v.')
    expect(container.querySelector('.hf-short-match-extra-time')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toBe(', 2 tegen 3, na verlenging, gewonnen')
  })

  it('keeps n.v. from the eye after a shoot-out, and still says it', () => {
    const { container } = render(
      <ShortMatch
        extraTime
        goalsAgainst={1}
        goalsFor={1}
        home
        opponent="Testclub"
        penaltiesAgainst={3}
        penaltiesFor={4}
      />,
    )

    expect(container.querySelector('.hf-short-match-extra-time')).toBeNull()
    expect(container.querySelector('.hf-visually-hidden')?.textContent).toContain(', na verlenging, na strafschoppen')
  })

  it('adds the words of linkContext inside the link, for a screen reader only', () => {
    const { container } = render(
      <ShortMatch
        goalsAgainst={0}
        goalsFor={1}
        home
        href="#wedstrijd"
        linkContext="1.000e wedstrijd"
        opponent="Testclub"
      />,
    )

    expect(container.querySelector('a > .hf-visually-hidden')?.textContent).toBe(', 1.000e wedstrijd')
  })

  it('is plain text without href, and one link around the whole line with it', () => {
    const plain = render(<ShortMatch goalsAgainst={0} goalsFor={1} home opponent="Testclub" />)

    expect(plain.container.querySelector('a')).toBeNull()

    const linked = render(<ShortMatch goalsAgainst={0} goalsFor={1} home href="#wedstrijd" opponent="Testclub" />)
    const link = linked.container.querySelector('a')

    expect(link?.getAttribute('href')).toBe('#wedstrijd')
    expect(link?.textContent).toContain('Testclub thuis')
    expect(link?.querySelector('.hf-short-match-result')).not.toBeNull()
  })

  it('passes other props on to the line', () => {
    const { container } = render(
      <ShortMatch className="extra" data-test="x" goalsAgainst={0} goalsFor={1} home opponent="Testclub" />,
    )

    expect(container.firstElementChild?.classList.contains('hf-short-match')).toBe(true)
    expect(container.firstElementChild?.classList.contains('extra')).toBe(true)
    expect(container.firstElementChild?.getAttribute('data-test')).toBe('x')
  })
})

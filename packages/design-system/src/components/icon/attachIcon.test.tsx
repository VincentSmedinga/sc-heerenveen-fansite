import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { attachIcon } from './attachIcon'

const icon = <svg data-testid="icon" />

const html = (node: React.ReactNode) => {
  const { container } = render(<p>{node}</p>)

  return container.querySelector('p')?.innerHTML
}

describe('attachIcon', () => {
  it('puts the icon behind the last letter of the last word, in a group that does not break', () => {
    expect(html(attachIcon('Alle podcasts', icon, 'after'))).toBe(
      'Alle <span class="hf-icon-word">podcast<span class="hf-icon-tail">s<svg data-testid="icon"></svg></span></span>',
    )
  })

  it('puts the icon in front of the first letter of the first word, in a group that does not break', () => {
    expect(html(attachIcon('Laad 5 meer', icon, 'before'))).toBe(
      '<span class="hf-icon-word"><span class="hf-icon-head"><svg data-testid="icon"></svg>L</span>aad</span> 5 meer',
    )
  })

  it('puts the word with the icon in a span that may break, so a word longer than the line breaks', () => {
    const { container } = render(<p>{attachIcon('Alle doelpuntenmakers', icon, 'after')}</p>)

    expect(container.querySelector('.hf-icon-word')?.textContent).toBe('doelpuntenmakers')
    expect(container.querySelector('.hf-icon-word > .hf-icon-tail')?.textContent).toBe('s')
  })

  it('takes a text of one word whole in the span', () => {
    expect(html(attachIcon('Volgende', icon, 'after'))).toBe(
      '<span class="hf-icon-word">Volgend<span class="hf-icon-tail">e<svg data-testid="icon"></svg></span></span>',
    )
    expect(html(attachIcon('Vorige', icon, 'before'))).toBe(
      '<span class="hf-icon-word"><span class="hf-icon-head"><svg data-testid="icon"></svg>V</span>orige</span>',
    )
    expect(html(attachIcon('A', icon, 'after'))).toBe(
      '<span class="hf-icon-word"><span class="hf-icon-tail">A<svg data-testid="icon"></svg></span></span>',
    )
  })

  it('leaves out the white space at the end of the last word and at the start of the first', () => {
    expect(html(attachIcon('Alle podcasts \n', icon, 'after'))).toBe(
      'Alle <span class="hf-icon-word">podcast<span class="hf-icon-tail">s<svg data-testid="icon"></svg></span></span>',
    )
    expect(html(attachIcon('\n  Laad 5 meer', icon, 'before'))).toBe(
      '<span class="hf-icon-word"><span class="hf-icon-head"><svg data-testid="icon"></svg>L</span>aad</span> 5 meer',
    )
  })

  it('splits the last text of several children, and keeps the rest as it is', () => {
    expect(html(attachIcon([<b key="a">Apple</b>, ' Podcasts nu'], icon, 'after'))).toBe(
      '<b>Apple</b> Podcasts <span class="hf-icon-word">n<span class="hf-icon-tail">u<svg data-testid="icon"></svg></span></span>',
    )
  })

  it('keeps only the letter next to the icon with `letter`, so the rest of the word can break', () => {
    expect(html(attachIcon('fansite@heerenveen.org', icon, 'before', 'letter'))).toBe(
      '<span class="hf-icon-head"><svg data-testid="icon"></svg>f</span>ansite@heerenveen.org',
    )
    expect(html(attachIcon('fansite@heerenveen.org', icon, 'after', 'letter'))).toBe(
      'fansite@heerenveen.or<span class="hf-icon-tail">g<svg data-testid="icon"></svg></span>',
    )
    expect(html(attachIcon('  Mail ons  ', icon, 'before', 'letter'))).toBe(
      '<span class="hf-icon-head"><svg data-testid="icon"></svg>M</span>ail ons  ',
    )
  })

  it('takes the icon alone in a group when the content does not end with text', () => {
    expect(html(attachIcon(<b>Apple</b>, icon, 'after'))).toBe(
      '<b>Apple</b><span class="hf-icon-tail"><svg data-testid="icon"></svg></span>',
    )
  })
})

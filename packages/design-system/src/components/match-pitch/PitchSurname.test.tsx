import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { nameWords, PitchSurname } from './PitchSurname'

describe('nameWords', () => {
  it.each([
    ['Schets', ['Schets']],
    ['Van der Demo', ['Van der Demo']],
    ['B. Patroon', ['B. Patroon']],
    ['Demo Testdorpsma', ['Demo', 'Testdorpsma']],
    ['De Proef Modelhuizen', ['De Proef', 'Modelhuizen']],
    ['Schets-Patroon', ['Schets-Patroon']],
  ])('keeps a prefix or an initial with its word in %s', (name, words) => {
    expect(nameWords(name)).toEqual(words)
  })
})

describe('PitchSurname', () => {
  it('is one box for a name of one word', () => {
    const { container } = render(<PitchSurname name="Schets" />)

    expect(container.querySelector('.hf-pitch-player-surname')?.textContent).toBe('Schets')
    expect(container.querySelector('.hf-pitch-player-word')).toBeNull()
  })

  it('has a box for each word, with the text of the name unchanged', () => {
    const { container } = render(<PitchSurname name="Van der Demo Testdorpsma" />)

    expect([...container.querySelectorAll('.hf-pitch-player-word')].map((word) => word.textContent)).toEqual([
      'Van der Demo',
      'Testdorpsma',
    ])
    expect(container.textContent).toBe('Van der Demo Testdorpsma')
  })

  it('marks only a word longer than any name of ours, which may break on a lying pitch', () => {
    const long = '.hf-pitch-player-surname-long'

    expect(render(<PitchSurname name="Constantinovici" />).container.querySelector(long)).toBeNull()
    expect(render(<PitchSurname name="Van der Meulen-Voorbeeld" />).container.querySelector(long)).toBeNull()
    expect(render(<PitchSurname name="Wimmelbergenhuizen" />).container.querySelector(long)).not.toBeNull()
  })
})

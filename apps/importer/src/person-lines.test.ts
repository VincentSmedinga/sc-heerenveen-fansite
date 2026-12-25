import { describe, expect, it } from 'vitest'

import { lineMap, personLines } from './person-lines.ts'

describe('the list of lines of persons', () => {
  it('gives the five persons of #1941 the line they started most of their matches in', () => {
    const lines = lineMap(personLines)

    expect(lines.get('Harry Decheiver')).toBe('middenvelder')
    expect(lines.get('Erik ten Voorde')).toBe('verdediger')
    expect(lines.get('Joop Gall')).toBe('middenvelder')
    expect(lines.get('René van der Gijp')).toBe('aanvaller')
    expect(lines.get('Stanley MacDonald')).toBe('verdediger')
  })

  it('makes the sixteen persons of #2569 whom Wikidata keeps too far back forwards', () => {
    const lines = lineMap(personLines)
    const forwards = [
      'Alireza Jahanbakhsh',
      'Antoine Colassin',
      'Bilal Başacıkoğlu',
      'Filip Stevanović',
      'Ignacio Tuhuteru',
      'Loizos Loizou',
      'Luciano Narsingh',
      'Marco Rojas',
      'Patrik Ingelsten',
      'Rajiv van La Parra',
      'Reza Ghoochannejhad',
      'Romeo Wouden',
      'Sebastiaan Steur',
      'Tarik Elyounoussi',
      'Tarik Kada',
      'Yanic Wildschut',
    ]

    expect(forwards.map((title) => lines.get(title))).toEqual(forwards.map(() => 'aanvaller'))
  })

  it('makes Caner Cavlan and Mats Köhlert defenders, as #2569 says', () => {
    const lines = lineMap(personLines)

    expect(lines.get('Caner Cavlan')).toBe('verdediger')
    expect(lines.get('Mats Köhlert')).toBe('verdediger')
  })

  it('names each person once, so no entry silently wins over another', () => {
    const titles = personLines.map(({ title }) => title)

    expect(new Set(titles).size).toBe(titles.length)
  })
})

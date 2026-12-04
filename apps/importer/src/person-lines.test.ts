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

  it('names each person once, so no entry silently wins over another', () => {
    const titles = personLines.map(({ title }) => title)

    expect(new Set(titles).size).toBe(titles.length)
  })
})

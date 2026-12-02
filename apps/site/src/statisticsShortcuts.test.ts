import { describe, expect, it } from 'vitest'

import { playerFiguresShortcuts, playerFiguresShortcutsFor } from './statisticsShortcuts'

describe('playerFiguresShortcuts', () => {
  it('has three links, to the cards Doelpuntenmakers, Doelpunten per linie and Bijzondere doelpunten, in the order of the page', () => {
    expect(playerFiguresShortcuts).toEqual([
      { href: '#doelpuntenmakers', label: 'Doelpuntenmakers' },
      { href: '#doelpunten-per-linie', label: 'Linies' },
      { href: '#bijzondere-doelpunten', label: 'Bijzondere doelpunten' },
    ])
  })
})

describe('playerFiguresShortcutsFor', () => {
  it('is the three links without reports', () => {
    expect(playerFiguresShortcutsFor(false)).toBe(playerFiguresShortcuts)
  })

  it('adds Alle spelers after Doelpuntenmakers, Doelpunten per linie after it, and Assists, Minuten, Invallers, Negentig minuten, Starters and Finishers before the special goals when there are reports, with no anchor twice', () => {
    const links = playerFiguresShortcutsFor(true)

    expect(links.map(({ href }) => href)).toEqual([
      '#doelpuntenmakers',
      '#alle-spelers',
      '#doelpunten-per-linie',
      '#assists',
      '#minuten',
      '#invallers-die-scoorden',
      '#negentig-minuten',
      '#starters',
      '#finishers',
      '#bijzondere-doelpunten',
    ])
    expect(new Set(links.map(({ href }) => href)).size).toBe(links.length)
  })
})

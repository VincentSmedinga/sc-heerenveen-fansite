import { shortMatchPlace } from '@fansite/design-system'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { RecordFigures } from './record-figures'

import { cleanSheetsOf } from './matches'
import { CleanSheetsShortCard, RecordShortCard, TopScorersShortCard } from './PlayersTopCards'
import { matchData } from './test-matches'
import { recordPlayer } from './test-record-figures'
import { withoutIcons } from './without-icons'

/** The text of some HTML, as a screen reader and a copy have it. */
const plain = (html: string) => html.replaceAll(/<[^>]*>/g, '').replaceAll('\u2060', '')

/** Players with an assist each: the places are 5 (one), 3 (two), 2 (four players) and 1. */
const players = [
  recordPlayer(1, 'Een Alleen', { assists: 5, minutes: 1170 }),
  recordPlayer(2, 'Twee Eerste', { assists: 3, minutes: 90 }),
  recordPlayer(3, 'Twee Tweede', { assists: 3, minutes: 90 }),
  recordPlayer(4, 'Vier Een', { assists: 2, minutes: 45 }),
  recordPlayer(5, 'Vier Twee', { assists: 2, minutes: 45 }),
  recordPlayer(6, 'Vier Drie', { assists: 2, minutes: 45 }),
  recordPlayer(7, 'Vier Vier', { assists: 2, minutes: 45 }),
  recordPlayer(8, 'Laatste Plaats', { assists: 1, minutes: 10 }),
]
const figures: RecordFigures = { goalsFor: 4, known: 3, maxMinutes: 300, played: 3, players, seasonHasRecords: true }

const cardOf = (figure: 'assists' | 'minutes') =>
  withoutIcons(renderToStaticMarkup(<RecordShortCard figure={figure} figures={figures} href={`/x#${figure}`} />))

describe('the small cards with a ranking', () => {
  it('show three places, a line each, with a place of one or two players named and a bigger place as a number', () => {
    const html = cardOf('assists')

    expect(html.match(/<li /g)).toHaveLength(3)
    expect(plain(html)).toContain('Een Alleen5')
    expect(plain(html)).toContain('Twee Eerste, Twee Tweede3')
    expect(plain(html)).toContain('4 spelers2')
    expect(plain(html)).not.toContain('Vier Een')
    expect(plain(html)).not.toContain('Laatste Plaats')
  })

  it('give a bar to every line when the numbers differ, and leave it to the eye: it has no text and is hidden from a screen reader', () => {
    const html = cardOf('minutes')

    expect(html.match(/aria-hidden="true" class="hf-bar-list-track"/g)).toHaveLength(3)
    expect(html).toContain('--hf-bar-list-share:100')
  })

  it('make a bar of the minutes as long as its share of the playing time (#2784)', () => {
    // The most a player could have played is 1170 minutes, so 90 of them are 7.69%.
    expect([...cardOf('minutes').matchAll(/--hf-bar-list-share:([\d.]+)/g)].map(([, share]) => share)).toEqual([
      '100',
      '7.69',
      '3.85',
    ])
  })

  it('give no bars when the largest number is under 6, and keep the names and numbers (#2650)', () => {
    const html = cardOf('assists')

    expect(html).not.toContain('hf-bar-list-track')
    expect(plain(html)).toContain('Een Alleen5')
  })

  it('write the minutes as a share of the most a player can have, as the large card does (#1998)', () => {
    expect(plain(cardOf('minutes'))).toContain('Een Alleen100%')
    expect(plain(cardOf('minutes'))).toContain('Twee Eerste, Twee Tweede30,0%')
    expect(plain(cardOf('minutes'))).toContain('4 spelers15,0%')
    expect(plain(cardOf('minutes'))).toContain('Van het maximum van 300 minuten in 3 wedstrijden.')
    expect(plain(cardOf('assists'))).not.toContain('maximum')
  })

  it('end with a link that says where it goes, a different text on each card', () => {
    expect(plain(cardOf('assists'))).toContain('Alle spelers op assists')
    expect(plain(cardOf('minutes'))).toContain('Alle spelers op minuten')
    expect(cardOf('assists')).toContain('href="/x#assists"')
  })

  it('are left out when nobody has a number', () => {
    const empty: RecordFigures = { ...figures, players: [recordPlayer(1, 'Geen Assist')] }

    expect(renderToStaticMarkup(<RecordShortCard figure="assists" figures={empty} href="/x" />)).toBe('')
  })

  it('show the top scorers of the season with the link to the large card', () => {
    const html = withoutIcons(
      renderToStaticMarkup(
        <TopScorersShortCard
          href="/spelers/doelpunten#doelpuntenmakers"
          // The matches whose scorers we know, so the card ranks them.
          matches={matchData.matches.filter((match) => match.goals.length > 0)}
        />,
      ),
    )

    expect(html).toContain('<h2 class="hf-heading-2" id="kort-doelpuntenmakers">Doelpuntenmakers</h2>')
    expect(html).toContain('href="/spelers/doelpunten#doelpuntenmakers"')
    expect(html.match(/<li /g)!.length).toBeLessThanOrEqual(3)
  })
})

describe('the small card De nul gehouden', () => {
  const render = (matches = matchData.matches, over?: string, addresses?: ReadonlyMap<string, string>) =>
    withoutIcons(
      renderToStaticMarkup(<CleanSheetsShortCard matches={matches} over={over} recordAddresses={addresses} />),
    )

  it('has the sentence with the number of times in bold, without the last time, and no link to the large card', () => {
    const html = render()
    const sheets = cleanSheetsOf(matchData.matches, 'all')

    expect(html).toContain(
      `<p><strong>${sheets.matches.length} keer</strong> de nul gehouden in ${sheets.played} wedstrijden</p>`,
    )
    expect(html).not.toContain('De laatste keer')
    expect(html).not.toContain('Alle wedstrijden waarin we de nul hielden')
    expect(html).not.toContain('#de-nul-gehouden')
  })

  it('lists every clean sheet of the season in one list, as the large card does', () => {
    const html = render()
    const { matches: sheets } = cleanSheetsOf(matchData.matches, 'all')

    expect(sheets.length).toBeGreaterThan(0)
    expect(html).toContain('<ul class="hf-list-lines" aria-labelledby="kort-de-nul-gehouden" role="list">')
    expect(html).not.toContain('<h3')
    expect(html.match(/<li/g) ?? []).toHaveLength(sheets.length)
    for (const sheet of sheets) {
      const score = sheet.home ? `${sheet.goalsFor}–0` : `0–${sheet.goalsFor}`

      expect(plain(html)).toContain(`${sheet.opponent}${shortMatchPlace(sheet)} ${score}`)
    }
  })

  it('links a line to the page of its match when it has one', () => {
    const [first] = cleanSheetsOf(matchData.matches, 'all').matches
    const html = render(
      matchData.matches,
      undefined,
      new Map([[`${first!.competition}|${first!.round}`, '/wedstrijden/2026-27/wedstrijd']]),
    )

    expect(html).toContain(
      `<a class="hf-short-match-link" href="/wedstrijden/2026-27/wedstrijd">${first!.opponent} ${first!.home ? 'thuis' : 'uit'} `,
    )
    expect(html.match(/<a /g)).toHaveLength(1)
  })

  it('says "Nog niet", without a list, when we have not kept a clean sheet', () => {
    const conceded = matchData.matches.map((match) => ({
      ...match,
      goalsAgainst: match.status === 'played' ? 1 : null,
    }))
    const html = render(conceded)

    expect(plain(html)).toContain('Nog niet de nul gehouden dit seizoen.')
    expect(html).not.toContain('<strong>')
    expect(html).not.toContain('<ul')
  })

  it('says without "nog" that we did not keep a clean sheet in a season that is over', () => {
    const conceded = matchData.matches.map((match) => ({
      ...match,
      goalsAgainst: match.status === 'played' ? 1 : null,
    }))
    const text = plain(render(conceded, '1991/92'))

    expect(text).toContain('In 1991/92 hebben we de nul niet gehouden.')
    expect(text).not.toContain('Nog niet')
  })

  it('is left out before a match is played', () => {
    expect(render(matchData.matches.filter((match) => match.status !== 'played'))).toBe('')
  })
})

describe('the small card Assists under the limit (#2609)', () => {
  const partly = { ...figures, players: [recordPlayer(1, 'Een Alleen', { assists: 6, goals: 50 })] }
  const html = withoutIcons(renderToStaticMarkup(<RecordShortCard figure="assists" figures={partly} href="/x" />))

  it('names a season that is over in the sentence', () => {
    const over = renderToStaticMarkup(<RecordShortCard figure="assists" figures={partly} href="/x" over="2023/24" />)

    expect(plain(over)).toContain('Van de 50 doelpunten zonder strafschop in 2023/24 kennen we er bij 6 de assist.')
  })

  it('has the sentence in place of the first three, and no link', () => {
    expect(plain(html)).toContain('Van de 50 doelpunten zonder strafschop kennen we er bij 6 de assist.')
    expect(html).not.toContain('<li')
    expect(html).not.toContain('href=')
  })
})

describe('the small card Doelpuntenmakers of a season with few known scorers (#2610)', () => {
  const played = matchData.matches.find((item) => item.goals.some((goal) => goal.ours && !goal.ownGoal))!
  const scorer = played.goals.find((goal) => goal.ours && !goal.ownGoal)!

  it('has the sentence in place of the first places', () => {
    const html = renderToStaticMarkup(
      <TopScorersShortCard
        href="/spelers/doelpunten#doelpuntenmakers"
        matches={[{ ...played, goals: [scorer], goalsFor: 10 }]}
      />,
    )

    expect(plain(html)).toContain('We kennen de maker van 1 van de 10 doelpunten.')
    expect(html).not.toContain('hf-bar-list')
    expect(html).toContain('href="/spelers/doelpunten#doelpuntenmakers"')
  })
})

describe('the small card Minuten when a match is missing', () => {
  it('says so', () => {
    const missing = { ...figures, players: [recordPlayer(1, 'Een Alleen', { minutes: 90, unknownMinutes: [7] })] }

    expect(renderToStaticMarkup(<RecordShortCard figure="minutes" figures={missing} href="/x" />)).toContain(
      'Van 1 wedstrijd kennen we niet alle minuten.',
    )
  })
})

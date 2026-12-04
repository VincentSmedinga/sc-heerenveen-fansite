import { describe, expect, it } from 'vitest'

import type { AllMatch } from './matches'

import { cupSeasonsOf, europeSeasonsOf, type SeasonProgress } from './cup-europe-seasons'
import { seasonCupFact, seasonEuropeFact } from './season-cup-europe'
import { earlierResults } from './test-results'

const [league] = earlierResults as [AllMatch]

const match = (own: Partial<AllMatch>): AllMatch => ({ ...league, goalsAgainst: 0, goalsFor: 1, ...own })

const cup = (matchDate: string, round: string, own: Partial<AllMatch> = {}) =>
  match({ competition: 'KNVB Beker', matchDate, round, ...own })

const europe = (matchDate: string, round: string, own: Partial<AllMatch> = {}) =>
  match({ competition: 'Europa League', matchDate, round, ...own })

const playOff = (
  matchDate: string,
  round: string,
  goalsFor: number,
  goalsAgainst: number,
  own: Partial<AllMatch> = {},
) => match({ competition: 'Play-offs Conference League', goalsAgainst, goalsFor, matchDate, round, ...own })

const lost = { goalsAgainst: 3, goalsFor: 1 }
const to = { goalsAgainst: null, goalsFor: null, status: 'scheduled' as const }

/** The lines of a season; the tests don't mind which season the matches are of. */
const cupFact = (matches: AllMatch[], current = false) => seasonCupFact(matches, '2025/26', current)
const europeFact = (matches: AllMatch[]) => seasonEuropeFact(matches, '2025/26')

describe('seasonCupFact and seasonEuropeFact', () => {
  describe('the cup', () => {
    it('says how the cup ended in a sentence, where the card Per seizoen says the round alone', () => {
      expect(cupFact([cup('2026-01-10', 'Kwartfinale', lost)])).toBe('KNVB Beker: uitgeschakeld in de kwartfinale')
      expect(cupFact([cup('2026-04-10', 'Finale', lost)])).toBe('KNVB Beker: verloren in de finale')
      expect(cupFact([cup('2026-04-10', 'Finale')])).toBe('KNVB Beker: gewonnen')
    })

    it('says "nog bezig" while the cup of the current season goes on, and not for a season that is over', () => {
      const going = [cup('2025-10-28', 'Eerste ronde'), cup('2025-12-02', 'Tweede ronde', to)]

      expect(cupFact(going, true)).toBe('KNVB Beker: nog bezig')
      expect(cupFact(going.slice(0, 1), true)).toBe('KNVB Beker: nog bezig')
      expect(cupFact(going.slice(0, 1))).toBe('KNVB Beker: 1 wedstrijd')
    })

    it('says the number of matches played for a round without a name, and for an outcome we do not know', () => {
      expect(
        cupFact([cup('1993-01-01', 'Wedstrijd 1'), cup('1993-02-01', 'Wedstrijd 2'), cup('1993-03-01', 'Wedstrijd 3')]),
      ).toBe('KNVB Beker: 3 wedstrijden')
      expect(
        cupFact([
          cup('2026-01-01', 'Tweede ronde'),
          cup('2026-02-01', 'Achtste finale', { goalsAgainst: null, goalsFor: null, status: 'result_unknown' }),
        ]),
      ).toBe('KNVB Beker: 2 wedstrijden')
    })

    it('counts nothing of a cancelled match, and has no part for a cup without a played match', () => {
      const cancelled = cup('2026-02-01', 'Kwartfinale', { ...to, status: 'cancelled' })

      expect(cupFact([cup('2026-01-01', 'Achtste finale', lost), cancelled])).toBe(
        'KNVB Beker: uitgeschakeld in de achtste finale',
      )
      expect(cupFact([cancelled])).toBeUndefined()
    })
  })

  describe('Europe', () => {
    it('says the tournament and the round of the last match, without what follows the comma', () => {
      expect(
        europeFact([
          europe('2025-09-18', 'Groepsfase, wedstrijd 1/6'),
          europe('2025-12-11', 'Groepsfase, wedstrijd 6/6'),
        ]),
      ).toBe('Europa League: groepsfase')
    })

    it('names both tournaments when we played two, with the round of the last', () => {
      expect(
        europeFact([
          match({ competition: 'Champions League', matchDate: '2025-08-12', round: 'Derde voorronde, wedstrijd 2/2' }),
          europe('2025-12-11', 'Groepsfase, wedstrijd 6/6'),
        ]),
      ).toBe('Champions League, Europa League: groepsfase')
    })

    it('says the number of matches for a round without a name', () => {
      expect(
        europeFact([
          match({ competition: 'UEFA Cup', matchDate: '2005-09-15', round: 'Wedstrijd 1' }),
          match({ competition: 'UEFA Cup', matchDate: '2005-12-15', round: 'Wedstrijd 2' }),
        ]),
      ).toBe('UEFA Cup: 2 wedstrijden')
    })

    it('has the play-offs for a European place after Europe, separated by a full stop', () => {
      expect(
        europeFact([europe('2025-09-18', 'Groepsfase, wedstrijd 1/6'), playOff('2026-05-21', 'Halve finale', 2, 3)]),
      ).toBe('Europa League: groepsfase. Play-offs Conference League: uitgeschakeld in de halve finale')
    })
  })

  describe('the play-offs', () => {
    it('says the competition and that we lost the round, as 2025/26 has it', () => {
      expect(europeFact([playOff('2026-05-21', 'Halve finale', 2, 3)])).toBe(
        'Play-offs Conference League: uitgeschakeld in de halve finale',
      )
    })

    it('says the outcome of the last round only, and that we won it', () => {
      // 2007/08: the semi-final is lost to Ajax and the second round is won against NAC Breda.
      expect(
        europeFact([
          playOff('2008-05-01', 'Halve finale, wedstrijd 1/2', 1, 2),
          playOff('2008-05-05', 'Halve finale, wedstrijd 2/2', 1, 3),
          playOff('2008-05-08', 'Ronde 2, wedstrijd 1/2', 2, 0),
          playOff('2008-05-12', 'Ronde 2, wedstrijd 2/2', 2, 2),
        ]),
      ).toBe('Play-offs Conference League: ronde 2 gewonnen')
    })

    it('takes the total of the two matches of a round, so a lost second match can still win it', () => {
      expect(
        europeFact([
          playOff('2015-05-21', 'Eerste ronde, wedstrijd 1/2', 3, 0),
          playOff('2015-05-24', 'Eerste ronde, wedstrijd 2/2', 0, 2),
        ]),
      ).toBe('Play-offs Conference League: eerste ronde gewonnen')
      expect(
        europeFact([
          playOff('2015-05-21', 'Tweede ronde, wedstrijd 1/2', 2, 2),
          playOff('2015-05-24', 'Tweede ronde, wedstrijd 2/2', 2, 5),
        ]),
      ).toBe('Play-offs Conference League: uitgeschakeld in de tweede ronde')
    })

    it('lets the shoot-out decide a round that is level, and says only the round without one', () => {
      const first = playOff('2015-05-21', 'Eerste ronde, wedstrijd 1/2', 1, 0)

      expect(
        europeFact([
          first,
          playOff('2015-05-24', 'Eerste ronde, wedstrijd 2/2', 0, 1, { penaltiesAgainst: 5, penaltiesFor: 4 }),
        ]),
      ).toBe('Play-offs Conference League: uitgeschakeld in de eerste ronde')
      expect(
        europeFact([
          first,
          playOff('2015-05-24', 'Eerste ronde, wedstrijd 2/2', 0, 1, { penaltiesAgainst: 3, penaltiesFor: 4 }),
        ]),
      ).toBe('Play-offs Conference League: eerste ronde gewonnen')
      expect(europeFact([first, playOff('2015-05-24', 'Eerste ronde, wedstrijd 2/2', 0, 1)])).toBe(
        'Play-offs Conference League: eerste ronde',
      )
    })

    it('says "nog bezig" while a match of the round is still to be played', () => {
      expect(
        europeFact([
          playOff('2026-05-21', 'Halve finale, wedstrijd 1/2', 2, 0),
          playOff('2026-05-24', 'Halve finale, wedstrijd 2/2', 0, 0, to),
        ]),
      ).toBe('Play-offs Conference League: nog bezig')
    })

    it('says the number of matches for rounds without a name, and when a result of the round is missing', () => {
      const old = (matchDate: string, round: string) =>
        playOff(matchDate, round, 1, 0, { competition: 'Play-offs UEFA Cup' })

      expect(
        europeFact([
          old('2006-04-22', 'Wedstrijd 1'),
          old('2006-04-26', 'Wedstrijd 2'),
          old('2006-04-30', 'Wedstrijd 3'),
        ]),
      ).toBe('Play-offs UEFA Cup: 3 wedstrijden')
      expect(
        europeFact([
          playOff('2015-05-21', 'Eerste ronde, wedstrijd 1/2', 1, 0),
          playOff('2015-05-24', 'Eerste ronde, wedstrijd 2/2', 0, 0, {
            goalsAgainst: null,
            goalsFor: null,
            status: 'result_unknown',
          }),
        ]),
      ).toBe('Play-offs Conference League: 2 wedstrijden')
    })

    it('counts nothing of a cancelled match', () => {
      expect(
        europeFact([
          playOff('2026-05-21', 'Halve finale', 2, 3),
          playOff('2026-05-25', 'Finale', 0, 0, { ...to, status: 'cancelled' }),
        ]),
      ).toBe('Play-offs Conference League: uitgeschakeld in de halve finale')
    })
  })

  describe('the lines', () => {
    it('has the cup on its own line, and Europe and the play-offs on the other', () => {
      const season = [
        playOff('2026-05-21', 'Halve finale', 2, 3),
        europe('2025-12-11', 'Groepsfase, wedstrijd 6/6'),
        cup('2026-01-10', 'Kwartfinale', lost),
      ]

      expect(cupFact(season)).toBe('KNVB Beker: uitgeschakeld in de kwartfinale')
      expect(europeFact(season)).toBe(
        'Europa League: groepsfase. Play-offs Conference League: uitgeschakeld in de halve finale',
      )
    })

    it('has no line Beker without a cup match, and no line Europa without Europe and the play-offs', () => {
      expect(cupFact([playOff('2026-05-21', 'Halve finale', 2, 3)])).toBeUndefined()
      expect(europeFact([cup('2026-01-10', 'Kwartfinale', lost)])).toBeUndefined()
      expect(cupFact([league])).toBeUndefined()
      expect(europeFact([league])).toBeUndefined()
      expect(cupFact([])).toBeUndefined()
      expect(europeFact([])).toBeUndefined()
    })

    it('does not count the Johan Cruijff Schaal for the cup, as the page Beker does not', () => {
      expect(
        cupFact([match({ competition: 'Johan Cruijff Schaal', matchDate: '2025-08-01', round: 'Finale' })]),
      ).toBeUndefined()
    })
  })

  describe('against the cards of Beker and Europa', () => {
    const matches = [
      cup('1993-05-20', 'Wedstrijd 6', lost),
      cup('1993-03-20', 'Wedstrijd 5'),
      cup('1997-05-08', 'Finale', lost),
      cup('2009-05-17', 'Finale', { goalsAgainst: 2, goalsFor: 2, penaltiesAgainst: 4, penaltiesFor: 5 }),
      cup('2012-03-21', 'Halve finale', lost),
      cup('2012-01-31', 'Kwartfinale'),
      europe('2010-12-02', 'Groepsfase, wedstrijd 6/6'),
      europe('2010-08-19', 'Play-offronde, wedstrijd 2/2'),
      match({ competition: 'UEFA Cup', matchDate: '2005-12-15', round: 'Wedstrijd 3' }),
    ].map((own) => ({ ...own, season: seasonOfDate(own.matchDate) }))

    /** The season of 2 October: 2009 is 2008/09, as in the tests of the cards. */
    function seasonOfDate(date: string) {
      const year = Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 7 ? 1 : 0)

      return `${year}/${String(year + 1).slice(2)}`
    }

    /** The words of a progress of the cards, or the number of matches when it has none. */
    const wordsOf = (progress: SeasonProgress) => (progress.kind === 'text' ? progress.text.toLowerCase() : undefined)

    it('says for every season the words of the card Per seizoen of Beker, in a sentence where we went out', () => {
      for (const { outIn, progress, season } of cupSeasonsOf(matches, '')) {
        const line = seasonCupFact(
          matches.filter((candidate) => candidate.season === season),
          season,
          false,
        )

        expect(line).toBeDefined()
        expect(line!.startsWith('KNVB Beker: ')).toBe(true)
        // The card says "Kwartfinale" where Seizoen says "uitgeschakeld in de kwartfinale".
        expect(line!.slice('KNVB Beker: '.length)).toEqual(
          outIn === undefined
            ? (wordsOf(progress) ?? expect.stringMatching(/^\d+ wedstrijd/u))
            : expect.stringMatching(new RegExp(`^(?:uitgeschakeld|verloren) in de ${outIn.toLowerCase()}$`, 'u')),
        )
      }
    })

    it('says for every season the tournament and the round that the card Per seizoen of Europa says', () => {
      for (const { progress, season, tournaments } of europeSeasonsOf(matches)) {
        const line = seasonEuropeFact(
          matches.filter((candidate) => candidate.season === season),
          season,
        )!
        const part = line.split('. ').find((candidate) => candidate.startsWith(`${tournaments.join(', ')}: `))!

        expect(part.slice(`${tournaments.join(', ')}: `.length)).toEqual(
          wordsOf(progress) ?? expect.stringMatching(/^\d+ wedstrijd/u),
        )
      }
    })
  })
})

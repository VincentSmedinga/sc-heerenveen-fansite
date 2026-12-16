import { describe, expect, it } from 'vitest'

import {
  coachPeriods,
  creditName,
  formatReadAt,
  formatStaffDate,
  formatTableDay,
  lastDayOf,
  matchMoment,
  ownListPeriods,
  stadiumPeriods,
  weekendText,
  wikipediaUrl,
} from './match-format'

// The afternoon of Sunday 25 October 2026 in the Netherlands, when summer time has just ended.
const now = new Date('2026-10-25T13:40:00Z')

const scheduled = { dateText: null, kickoffAt: null, matchDate: '2026-11-01', status: 'scheduled' } as const

describe('matchMoment', () => {
  it('writes the weekday, the date and the time of a kick-off in Dutch time, with the moment for machines', () => {
    expect(matchMoment({ ...scheduled, kickoffAt: new Date('2026-11-01T13:30:00Z') }, now)).toEqual({
      dateTime: '2026-11-01T13:30:00.000Z',
      time: 'zo 1 nov 14:30',
    })
  })

  it('counts summer time and winter time: the same UTC hour is an hour later in summer', () => {
    expect(
      matchMoment({ ...scheduled, kickoffAt: new Date('2027-05-09T14:30:00Z') }, new Date('2027-05-01T10:00:00Z')).time,
    ).toBe('zo 9 mei 16:30')
    expect(matchMoment({ ...scheduled, kickoffAt: new Date('2026-12-20T14:30:00Z') }, now).time).toBe('zo 20 dec 15:30')
  })

  it('puts a match late in the evening on the Dutch day, not the UTC day', () => {
    expect(matchMoment({ ...scheduled, kickoffAt: new Date('2026-11-01T23:30:00Z') }, now).time).toBe('ma 2 nov 00:30')
  })

  it('adds the year when it is not the year of now', () => {
    expect(matchMoment({ ...scheduled, kickoffAt: new Date('2027-02-14T13:30:00Z') }, now).time).toBe(
      'zo 14 feb 2027 14:30',
    )
  })

  it('writes the weekend as it is known while there is no kick-off, with the first day for machines', () => {
    expect(matchMoment({ ...scheduled, dateText: '12-14 februari 2027', matchDate: '2027-02-12' }, now)).toEqual({
      dateTime: '2027-02-12',
      time: 'weekend 12–14 februari',
    })
  })

  it('writes the day of a match to come without a time and without a text as of another one', () => {
    expect(matchMoment(scheduled, now)).toEqual({ dateTime: '2026-11-01', time: 'zo 1 nov' })
    expect(matchMoment({ ...scheduled, matchDate: '2027-01-16' }, now).time).toBe('za 16 jan 2027')
  })

  const played = (matchDate: string) => ({ dateText: null, kickoffAt: null, matchDate, status: 'played' }) as const

  it('writes the day and the year of a match that is played, without the weekday or the time', () => {
    expect(
      matchMoment(
        { dateText: null, kickoffAt: new Date('2026-10-18T16:45:00Z'), matchDate: '2026-10-18', status: 'played' },
        now,
      ),
    ).toEqual({ dateTime: '2026-10-18', time: '18 okt 2026' })
  })

  it('writes the year of a played match of this year and of another year, whatever day it is', () => {
    expect(matchMoment(played('2026-10-04'), now).time).toBe('4 okt 2026')
    expect(matchMoment(played('2015-10-24'), now).time).toBe('24 okt 2015')
    expect(matchMoment(played('2027-01-10'), now).time).toBe('10 jan 2027')
    expect(matchMoment(played('2026-10-04'), new Date('2030-03-01T10:00:00Z')).time).toBe('4 okt 2026')
  })

  it('writes a match without a known result as a played one', () => {
    expect(matchMoment({ ...played('1992-03-08'), status: 'result_unknown' }, now)).toEqual({
      dateTime: '1992-03-08',
      time: '8 mrt 1992',
    })
  })

  it('keeps the weekday of a match that is still to come', () => {
    expect(matchMoment({ ...scheduled, kickoffAt: new Date('2026-11-08T15:45:00Z') }, now)).toEqual({
      dateTime: '2026-11-08T15:45:00.000Z',
      time: 'zo 8 nov 16:45',
    })
  })

  it('writes the weekday and the year of a played match in the head of its page', () => {
    expect(matchMoment(played('2026-10-18'), now, { inHeader: true })).toEqual({
      dateTime: '2026-10-18',
      time: 'zo 18 okt 2026',
    })
    expect(matchMoment(played('2015-10-24'), now, { inHeader: true }).time).toBe('za 24 okt 2015')
    expect(matchMoment({ ...played('1992-03-08'), status: 'result_unknown' }, now, { inHeader: true }).time).toBe(
      'zo 8 mrt 1992',
    )
  })

  it('keeps the kick-off in the head of a match that is still to come', () => {
    expect(
      matchMoment({ ...scheduled, kickoffAt: new Date('2026-11-01T13:30:00Z') }, now, { inHeader: true }).time,
    ).toBe('zo 1 nov 14:30')
  })

  it('writes the weekday and the day alone for a match still to come, on the day it starts', () => {
    expect(
      matchMoment({ ...scheduled, kickoffAt: new Date('2026-11-01T13:30:00Z') }, now, { withoutTime: true }),
    ).toEqual({ dateTime: '2026-11-01', time: 'zo 1 nov' })
    expect(matchMoment({ ...scheduled, matchDate: '2027-01-16' }, now, { withoutTime: true }).time).toBe(
      'za 16 jan 2027',
    )
  })

  it('gives a played match its date also where the day alone is asked for', () => {
    expect(matchMoment(played('2026-10-04'), now, { withoutTime: true }).time).toBe('4 okt 2026')
  })
})

describe('lastDayOf', () => {
  it('gives the last day of a weekend, with or without the year', () => {
    expect(lastDayOf('12-14 februari 2027', '2027-02-12')).toBe('2027-02-14')
    expect(lastDayOf('24–26 oktober', '2026-10-24')).toBe('2026-10-26')
  })

  it('goes on into the next month, and the next year, when the weekend does', () => {
    expect(lastDayOf('30 januari-1 februari 2027', '2027-01-30')).toBe('2027-02-01')
    expect(lastDayOf('27 februari-1 maart 2028', '2028-02-27')).toBe('2028-03-01')
    expect(lastDayOf('31 december-2 januari', '2026-12-31')).toBe('2027-01-02')
  })

  it('gives the last day of a list of days the match may be played on (#1979)', () => {
    expect(lastDayOf('12, 13 of 14 januari 2027', '2027-01-12')).toBe('2027-01-14')
    expect(lastDayOf('8 en 9 april', '2027-04-08')).toBe('2027-04-09')
  })

  it('gives the day itself for a single day, a text it does not know and no text', () => {
    expect(lastDayOf('13 februari 2027', '2027-02-13')).toBe('2027-02-13')
    expect(lastDayOf('februari 2027', '2027-02-01')).toBe('2027-02-01')
    expect(lastDayOf(null, '2027-02-13')).toBe('2027-02-13')
  })
})

describe('weekendText', () => {
  it.each([
    ['12-14 februari 2027', 'weekend 12–14 februari'],
    ['12–14 februari', 'weekend 12–14 februari'],
    ['30 januari-1 februari 2027', 'weekend 30 januari–1 februari'],
    ['13 februari 2027', '13 februari'],
    ['12, 13 of 14 januari 2027', '12, 13 of 14 januari'],
    ['12 of 13 januari 2027', '12 of 13 januari'],
    ['12 en 13 januari', '12 en 13 januari'],
    ['in het voorjaar', 'in het voorjaar'],
  ])('writes %j as %j', (text, expected) => {
    expect(weekendText(text)).toBe(expected)
  })
})

describe('formatTableDay and formatReadAt', () => {
  it('writes the day a table holds for with the month in full', () => {
    expect(formatTableDay('2026-10-18')).toBe('18 oktober 2026')
  })

  it('writes the moment of reading in Dutch time, with winter time and summer time', () => {
    expect(formatReadAt(new Date('2026-10-25T12:05:00Z'))).toBe('25 oktober 2026 om 13:05')
    expect(formatReadAt(new Date('2026-07-25T12:05:00Z'))).toBe('25 juli 2026 om 14:05')
  })
})

describe('the links to Wikipedia', () => {
  it('links to the page, with an underscore for a space', () => {
    expect(wikipediaUrl('Eredivisie 2026/27 (mannenvoetbal)')).toBe(
      'https://nl.wikipedia.org/wiki/Eredivisie_2026/27_(mannenvoetbal)',
    )
  })

  it('names the pages for a link', () => {
    const name = (
      kind: Parameters<typeof creditName>[0]['kind'],
      season: string,
      language = 'nl',
      title = 'Een titel',
    ) => creditName({ kind, language, title }, season)

    expect(name('standings', '2026/27')).toBe('Eredivisie 2026/27')
    expect(name('standings', '1991/92', 'nl', 'Eerste divisie 1991/92')).toBe('Eerste divisie 1991/92')
    expect(name('standings', '1992/93', 'nl', 'Eerste divisie 1992/93 (mannenvoetbal)')).toBe('Eerste divisie 1992/93')
    expect(name('standings', '1993/94', 'nl', 'Eredivisie 1993/94')).toBe('Eredivisie 1993/94')
    expect(name('programme', '2026/27')).toBe('Programma Eredivisie 2026/27')
    expect(name('cup', '2026/27')).toBe('KNVB Beker 2026/27')
    expect(name('europa-league', '2012/13', 'en')).toBe('Europa League 2012/13 (Engelse Wikipedia)')
    expect(name('playoffs', '2025/26')).toBe('Play-offs Conference League 2025/26')
    expect(name('playoffs', '2012/13')).toBe('Play-offs Europa League 2012/13')
  })

  it('names the page of the nacompetitie of 1992/93 after the competition and the season', () => {
    expect(
      creditName(
        { kind: 'matches', language: 'nl', title: 'Eerste divisie 1992/93 (nacompetitie)/Wedstrijden' },
        '1992/93',
      ),
    ).toBe('Nacompetitie 1992/93')
  })

  it('names a page with the matches of 2007/08 to 2009/10 in Dutch, and says when it is the English Wikipedia', () => {
    expect(creditName({ kind: 'matches', language: 'nl', title: 'KNVB Beker 2008/09 (mannen)' }, '2008/09')).toBe(
      'KNVB Beker 2008/09 (mannen)',
    )
    expect(creditName({ kind: 'matches', language: 'en', title: '2009–10 SC Heerenveen season' }, '2009/10')).toBe(
      'sc Heerenveen in het seizoen 2009/10 (Engelse Wikipedia)',
    )
    expect(creditName({ kind: 'matches', language: 'en', title: '2008–09 UEFA Cup group stage' }, '2008/09')).toBe(
      'UEFA Cup 2008/09, groepsfase (Engelse Wikipedia)',
    )
    expect(creditName({ kind: 'matches', language: 'de', title: 'Een Duitse pagina' }, '2009/10')).toBe(
      'Een Duitse pagina (de.wikipedia.org)',
    )
  })

  it('links to the Wikipedia of the language of the page, and to the Dutch one without a language', () => {
    const title = '2012–13 UEFA Europa League qualifying (third and play-off round matches)'

    expect(wikipediaUrl(title, 'en')).toBe(
      'https://en.wikipedia.org/wiki/2012%E2%80%9313_UEFA_Europa_League_qualifying_(third_and_play-off_round_matches)',
    )
    expect(wikipediaUrl('KNVB Beker 2026/27 (mannen)', 'nl')).toBe(
      'https://nl.wikipedia.org/wiki/KNVB_Beker_2026/27_(mannen)',
    )
    expect(wikipediaUrl('Een pagina', 'evil.example/')).toBe('https://nl.wikipedia.org/wiki/Een_pagina')
  })
})

describe('formatStaffDate', () => {
  it('writes a day, a month or a year, and never a day it does not know', () => {
    expect(formatStaffDate({ date: '2026-03-14', precision: 'day' })).toBe('14 mrt 2026')
    expect(formatStaffDate({ date: '2009-09-01', precision: 'day' })).toBe('1 sep 2009')
    expect(formatStaffDate({ date: '1992-10-01', precision: 'month' })).toBe('okt 1992')
    expect(formatStaffDate({ date: '2004-01-01', precision: 'year' })).toBe('2004')
  })
})

describe('coachPeriods', () => {
  const coach = {
    endDate: null,
    endPrecision: null,
    interim: false,
    name: 'Testtrainer',
    startDate: '2020-07-01',
    startPrecision: 'day',
    wikipediaPage: null,
  } as const

  it('says nothing for a season with one coach: the name is enough', () => {
    expect(coachPeriods([coach])).toEqual([undefined])
    expect(coachPeriods([{ ...coach, endDate: '2026-03-14', endPrecision: 'day' }])).toEqual([undefined])
  })

  it('says "tot" and the day he stopped for each coach but the last, and "vanaf" and the day he began for the last', () => {
    const first = { ...coach, endDate: '2026-03-14', endPrecision: 'day', startDate: '2024-07-01' } as const
    const middle = { ...coach, endDate: '2026-04-30', endPrecision: 'day', startDate: '2026-03-15' } as const
    const last = { ...coach, startDate: '2026-05-01' } as const

    expect(coachPeriods([first, middle, last])).toEqual(['tot 14 mrt 2026', 'tot 30 apr 2026', 'vanaf 1 mei 2026'])
    expect(coachPeriods([first, last])).toEqual(['tot 14 mrt 2026', 'vanaf 1 mei 2026'])
  })

  it('says the month or the year for a date that is only known so', () => {
    const first = { ...coach, endDate: '1992-10-01', endPrecision: 'month', startDate: '1990-07-01' } as const
    const last = { ...coach, startDate: '1992-10-01', startPrecision: 'month' } as const
    const later = { ...coach, startDate: '2024-01-01', startPrecision: 'year' } as const

    expect(coachPeriods([first, last])).toEqual(['tot okt 1992', 'vanaf okt 1992'])
    expect(coachPeriods([first, later])[1]).toBe('vanaf 2024')
  })

  it('says nothing for a coach but the last who has no end in the table', () => {
    expect(coachPeriods([coach, { ...coach, startDate: '2026-05-01' }])).toEqual([undefined, 'vanaf 1 mei 2026'])
  })
})

describe('stadiumPeriods', () => {
  const season = (firstSeason: string, lastSeason = firstSeason) => ({ firstSeason, lastSeason })

  it('says nothing for one name: the name is enough', () => {
    expect(stadiumPeriods([season('2020/21', '2025/26')])).toEqual([undefined])
  })

  it('says "t/m" for the first name and "vanaf" for the last, with two names', () => {
    expect(stadiumPeriods([season('2020/21', '2021/22'), season('2022/23', '2025/26')])).toEqual([
      't/m 2021/22',
      'vanaf 2022/23',
    ])
  })

  it('says the season of a name in the middle that lasted one season, and "t/m" when it lasted longer', () => {
    expect(
      stadiumPeriods([season('2018/19'), season('2019/20'), season('2020/21', '2022/23'), season('2023/24')]),
    ).toEqual(['t/m 2018/19', '2019/20', '2020/21 t/m 2022/23', 'vanaf 2023/24'])
  })

  it('says the season of the one name in the middle of three', () => {
    expect(stadiumPeriods([season('2018/19'), season('2019/20'), season('2020/21')])).toEqual([
      't/m 2018/19',
      '2019/20',
      'vanaf 2020/21',
    ])
  })

  it('says nothing for a club without a name', () => {
    expect(stadiumPeriods([])).toEqual([])
  })
})

describe('ownListPeriods', () => {
  const season = (startSeason: string) => ({ startDay: null, startSeason })
  const day = (startDay: string) => ({ startDay, startSeason: null })
  const first = { startDay: null, startSeason: null }

  it('says nothing for one name, and for a club without a list', () => {
    expect(ownListPeriods([first])).toEqual([undefined])
    expect(ownListPeriods([])).toEqual([])
  })

  it('says "t/m" with the season before when the next name starts with a season, and "vanaf" with its season', () => {
    expect(ownListPeriods([first, season('2019/20')])).toEqual(['t/m 2018/19', 'vanaf 2019/20'])
  })

  it('says "tot" with the day when the next name starts with a day, and "vanaf" with that day', () => {
    expect(ownListPeriods([first, day('2021-02-14')])).toEqual(['tot 14 feb 2021', 'vanaf 14 feb 2021'])
  })

  it('counts the season before across the turn of the century and the years that start with a zero', () => {
    expect(ownListPeriods([first, season('2000/01')])).toEqual(['t/m 1999/00', 'vanaf 2000/01'])
    expect(ownListPeriods([first, season('2010/11')])).toEqual(['t/m 2009/10', 'vanaf 2010/11'])
  })

  it('says the start and the end of a name in the middle, in the form of the two starts around it', () => {
    expect(ownListPeriods([first, season('2018/19'), season('2021/22'), season('2023/24')])).toEqual([
      't/m 2017/18',
      '2018/19 t/m 2020/21',
      '2021/22 t/m 2022/23',
      'vanaf 2023/24',
    ])
    expect(ownListPeriods([first, season('2019/20'), day('2021-02-14'), season('2022/23')])).toEqual([
      't/m 2018/19',
      '2019/20 tot 14 feb 2021',
      '14 feb 2021 t/m 2021/22',
      'vanaf 2022/23',
    ])
    expect(ownListPeriods([first, day('2019-08-10'), day('2020-02-01'), season('2020/21')])).toEqual([
      'tot 10 aug 2019',
      '10 aug 2019 tot 1 feb 2020',
      '1 feb 2020 t/m 2019/20',
      'vanaf 2020/21',
    ])
  })

  it('says only the season of a name in the middle that lasted one season', () => {
    expect(ownListPeriods([first, season('2019/20'), season('2020/21')])).toEqual([
      't/m 2018/19',
      '2019/20',
      'vanaf 2020/21',
    ])
  })
})

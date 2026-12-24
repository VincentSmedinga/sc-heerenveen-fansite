import { describe, expect, it } from 'vitest'

import { readCupRows } from './skipped-cup-matches.ts'

// Rows as the page of the KNVB Beker has them for its early rounds.
const table = (...rows: string[]) => `== 2e ronde ==\n{| class="wikitable"\n|-\n${rows.join('\n|-\n')}\n|}`

describe('the matches of ours in the tables of a cup page', () => {
  it('reads the day and the two clubs of a row', () => {
    const text = table(
      "| 24 september 2008\n| [[MVV Maastricht|MVV]] – '''[[sc Heerenveen]]'''\n| 0 – 3 (0 – 2)",
      "| align=\"center\"|5 januari 2009 || '''[[sc Heerenveen]]''' * – [[FC Oss]] || 1 – 0",
    )

    expect(readCupRows(text)).toEqual([
      { day: '24 september 2008', matchDate: '2008-09-24', teams: 'MVV – sc Heerenveen' },
      { day: '5 januari 2009', matchDate: '2009-01-05', teams: 'sc Heerenveen * – FC Oss' },
    ])
  })

  it('leaves out Jong sc Heerenveen, other clubs, a draw and a list of clubs', () => {
    const text = table(
      '| 24 september 2008\n| [[ADO Den Haag]] – [[sc Heerenveen|Jong sc Heerenveen]]\n| 1 – 0',
      '| 24 september 2008\n| [[FC Oss]] – [[FC Eindhoven]]\n| 1 – 0',
      '| [[sc Heerenveen]] – [[FC Oss]]',
      '| 24 september 2008\n| [[sc Heerenveen]] || [[FC Eindhoven]]',
    )

    expect(readCupRows(text)).toEqual([])
  })

  it('keeps the day of a rowspan for the rows under it, and no longer', () => {
    const text = table(
      '| rowspan="2" | 24 september 2008\n| [[FC Oss]] – [[FC Eindhoven]]\n| 1 – 0',
      '| [[MVV Maastricht|MVV]] – [[sc Heerenveen]]<sup>1</sup>\n| 0 – 3',
      '| [[sc Heerenveen]] – [[FC Volendam]]\n| 1 – 0',
    )

    expect(readCupRows(text)).toEqual([
      { day: '24 september 2008', matchDate: '2008-09-24', teams: 'MVV – sc Heerenveen' },
    ])
  })

  it('reads a long line of attributes without a bar at once', () => {
    expect(readCupRows(table(`| ${'a=1'.repeat(50_000)}`))).toEqual([])
  })
})

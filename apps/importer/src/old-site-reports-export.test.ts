import { describe, expect, it } from 'vitest'

import { cleanReportText, excludedReports, reportOfRow, unsourcedReports } from './old-site-reports-export.ts'

describe('cleanReportText', () => {
  it('keeps the words of a link and drops its address', () => {
    expect(cleanReportText('Zie de [url=http://example.com/a?b=1 newwindow]voorbeschouwing[/url] terug.')).toBe(
      'Zie de voorbeschouwing terug.',
    )
  })

  it('drops an image with its address and its caption', () => {
    expect(
      cleanReportText('[image align=right alt=Een verzonnen onderschrift]map/foto.jpg[/image]De wedstrijd begon.'),
    ).toBe('De wedstrijd begon.')
    expect(cleanReportText('[IMAGE]map/foto.jpg[/IMAGE]')).toBeNull()
  })

  it('leaves no code between square brackets, also one without its partner', () => {
    expect(cleanReportText('[b]Vet[/b] en [image align=left]los en [/url] weg')).toBe('Vet en los en weg')
  })

  it('keeps line breaks, with at most one empty line, and tidies the space around them', () => {
    expect(cleanReportText('  Een.  \r\nTwee.\r\n\r\n\r\n\r\nDrie.\t\u00a0Vier.\r\n')).toBe(
      'Een.\nTwee.\n\nDrie. Vier.',
    )
  })

  it('keeps accents and quotation marks', () => {
    expect(cleanReportText('Håkansson zei: ’t is “mooi”, één-nul.')).toBe('Håkansson zei: ’t is “mooi”, één-nul.')
  })

  it('leaves markup as it is, since the site shows it as text', () => {
    expect(cleanReportText('Een <b>vet</b> woord')).toBe('Een <b>vet</b> woord')
  })

  it('is null for an empty text and for one that is only an address', () => {
    for (const text of [null, undefined, '', ' \r\n ', 'http://example.com/show?id=1&db=2', 'www.example.com']) {
      expect(cleanReportText(text)).toBeNull()
    }
  })
})

describe('reportOfRow', () => {
  const row = { kort: 'Kort.', tweedehelft: 'Na rust.', wsd_code: 'psv.thuis', wsd_seizoen: '0102' }

  it('gives the parts that have text, under the names of the file', () => {
    expect(reportOfRow(row)).toEqual({ matchCode: 'psv.thuis', secondHalf: 'Na rust.', summary: 'Kort.' })
  })

  it('leaves out the summary that is only the name of the referee', () => {
    const named = { kort: 'Jan Fluit', wsd_code: 'nec.uit', wsd_seizoen: '9596' }

    expect(reportOfRow(named)).toBeNull()
    expect(reportOfRow({ ...named, tweedehelft: 'Na rust.' })).toEqual({ matchCode: 'nec.uit', secondHalf: 'Na rust.' })
  })

  it('is null without any text', () => {
    expect(reportOfRow({ kort: '', wsd_code: 'psv.thuis', wsd_seizoen: '0102' })).toBeNull()
  })

  it('takes the first half of FC Utrecht away from the line-up column', () => {
    const utrecht = { opstellingen: 'Voor rust.', tweedehelft: 'Na rust.', wsd_code: 'fcutrecht.uit' }

    expect(reportOfRow({ ...utrecht, wsd_seizoen: '9899' })).toEqual({
      firstHalf: 'Voor rust.',
      matchCode: 'fcutrecht.uit',
      secondHalf: 'Na rust.',
    })
  })

  it('divides the line-up column of Roda JC at home over the summary and the halves', () => {
    const report = reportOfRow({
      kort: 'Kort.',
      opstellingen:
        'Opening.\r\n\r\nEerste.\r\n \r\nNog eerste.\r\n\r\nDe tweede helft kon lange tijd niet boeien.\r\n\r\nSlot.',
      wsd_code: 'rodajc.thuis',
      wsd_seizoen: '0304',
    })

    expect(report).toEqual({
      firstHalf: 'Eerste.\n\nNog eerste.',
      matchCode: 'rodajc.thuis',
      secondHalf: 'De tweede helft kon lange tijd niet boeien.\n\nSlot.',
      summary: 'Kort.\n\nOpening.',
    })
    // In the order of the file, a part that is added included.
    expect(Object.keys(report ?? {})).toEqual(['firstHalf', 'secondHalf', 'summary', 'matchCode'])
  })

  it('takes nothing from the line-up column of another match', () => {
    for (const other of [
      { wsd_code: 'fcutrecht.uit', wsd_seizoen: '9900' },
      { wsd_code: 'rodajc.thuis', wsd_seizoen: '9899' },
      { wsd_code: 'psv.thuis', wsd_seizoen: '0102' },
    ]) {
      expect(reportOfRow({ ...other, opstellingen: 'Nieuws over de opstelling.' })).toBeNull()
      expect(reportOfRow({ ...other, kort: 'Kort.', opstellingen: 'Nieuws.' })).toEqual({
        matchCode: other.wsd_code,
        summary: 'Kort.',
      })
    }
  })

  it('puts the second half of NAC away under its own part', () => {
    const nac = {
      conclusies: 'Slot.',
      eerstehelft: 'Voor rust.\n\nNAC maakte in de 92ste minuut nog een doelpunt.',
      wsd_code: 'nac.uit',
      wsd_seizoen: '0304',
    }

    expect(reportOfRow(nac)).toEqual({
      conclusion: 'Slot.',
      firstHalf: 'Voor rust.',
      matchCode: 'nac.uit',
      secondHalf: 'NAC maakte in de 92ste minuut nog een doelpunt.',
    })
  })

  it('takes over no part of the matches that name a source outside the Fansite', () => {
    expect([...excludedReports].sort()).toEqual([
      '0001/rkcwaalwijk.thuis',
      '0102/fcbasel.thuis',
      '0102/nac.thuis',
      '0304/fcgroningen.thuis',
      '9192/vvrozenburg.bekeruit',
      '9596/fctwente.thuis',
      '9596/fctwente.uit',
      '9798/fctwente.thuis',
      '9900/sparta.uit',
    ])
    for (const key of excludedReports) {
      const [season, code] = key.split('/') as [string, string]

      expect(reportOfRow({ ...row, wsd_code: code, wsd_seizoen: season })).toBeNull()
    }
  })

  it('takes over no part of the seven matches before 1997/98 without a known source', () => {
    expect([...unsourcedReports].sort()).toEqual([
      '9293/ajax.bekeruit',
      '9394/ajax.bekeruit',
      '9495/feyenoord.bekerthuis',
      '9495/rkcwaalwijk.thuis',
      '9495/rkcwaalwijk.uit',
      '9596/rkcwaalwijk.uit',
      '9697/lillestrom.thuis',
    ])
    for (const key of unsourcedReports) {
      const [season, code] = key.split('/') as [string, string]

      expect(reportOfRow({ ...row, wsd_code: code, wsd_seizoen: season })).toBeNull()
    }
  })
})

import { describe, expect, it } from 'vitest'

import { cleanRecapText, excludedRecaps, recapOfRow, unsourcedRecaps } from './old-site-recaps-export.ts'

describe('cleanRecapText', () => {
  it('keeps the words of a link and drops its address', () => {
    expect(cleanRecapText('Zie de [url=http://example.com/a?b=1 newwindow]voorbeschouwing[/url] terug.')).toBe(
      'Zie de voorbeschouwing terug.',
    )
  })

  it('drops an image with its address and its caption', () => {
    expect(
      cleanRecapText('[image align=right alt=Een verzonnen onderschrift]map/foto.jpg[/image]De wedstrijd begon.'),
    ).toBe('De wedstrijd begon.')
    expect(cleanRecapText('[IMAGE]map/foto.jpg[/IMAGE]')).toBeNull()
  })

  it('leaves no code between square brackets, also one without its partner', () => {
    expect(cleanRecapText('[b]Vet[/b] en [image align=left]los en [/url] weg')).toBe('Vet en los en weg')
  })

  it('keeps line breaks, with at most one empty line, and tidies the space around them', () => {
    expect(cleanRecapText('  Een.  \r\nTwee.\r\n\r\n\r\n\r\nDrie.\t\u00a0Vier.\r\n')).toBe('Een.\nTwee.\n\nDrie. Vier.')
  })

  it('keeps accents and quotation marks', () => {
    expect(cleanRecapText('Håkansson zei: ’t is “mooi”, één-nul.')).toBe('Håkansson zei: ’t is “mooi”, één-nul.')
  })

  it('leaves markup as it is, since the site shows it as text', () => {
    expect(cleanRecapText('Een <b>vet</b> woord')).toBe('Een <b>vet</b> woord')
  })

  it('is null for an empty text and for one that is only an address', () => {
    for (const text of [null, undefined, '', ' \r\n ', 'http://example.com/show?id=1&db=2', 'www.example.com']) {
      expect(cleanRecapText(text)).toBeNull()
    }
  })
})

describe('recapOfRow', () => {
  const row = { kort: 'Kort.', tweedehelft: 'Na rust.', wsd_code: 'psv.thuis', wsd_seizoen: '0102' }

  it('gives the parts that have text, under the names of the file', () => {
    expect(recapOfRow(row)).toEqual({ matchCode: 'psv.thuis', secondHalf: 'Na rust.', summary: 'Kort.' })
  })

  it('leaves out the summary that is only the name of the referee', () => {
    const named = { kort: 'Jan Fluit', wsd_code: 'nec.uit', wsd_seizoen: '9596' }

    expect(recapOfRow(named)).toBeNull()
    expect(recapOfRow({ ...named, tweedehelft: 'Na rust.' })).toEqual({ matchCode: 'nec.uit', secondHalf: 'Na rust.' })
  })

  it('is null without any text', () => {
    expect(recapOfRow({ kort: '', wsd_code: 'psv.thuis', wsd_seizoen: '0102' })).toBeNull()
  })

  it('takes over no part of the matches that name a source outside the Fansite', () => {
    expect([...excludedRecaps].sort()).toEqual([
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
    for (const key of excludedRecaps) {
      const [season, code] = key.split('/') as [string, string]

      expect(recapOfRow({ ...row, wsd_code: code, wsd_seizoen: season })).toBeNull()
    }
  })

  it('takes over no part of the seven matches before 1997/98 without a known source', () => {
    expect([...unsourcedRecaps].sort()).toEqual([
      '9293/ajax.bekeruit',
      '9394/ajax.bekeruit',
      '9495/feyenoord.bekerthuis',
      '9495/rkcwaalwijk.thuis',
      '9495/rkcwaalwijk.uit',
      '9596/rkcwaalwijk.uit',
      '9697/lillestrom.thuis',
    ])
    for (const key of unsourcedRecaps) {
      const [season, code] = key.split('/') as [string, string]

      expect(recapOfRow({ ...row, wsd_code: code, wsd_seizoen: season })).toBeNull()
    }
  })
})

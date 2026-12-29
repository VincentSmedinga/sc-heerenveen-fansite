import { readFileSync } from 'node:fs'
import path from 'node:path'
import { inflateSync } from 'node:zlib'

// The fonts of the share images (#2902): the static files of Atkinson in `share-fonts/`. The
// server reads them once. The path is from the folder of the site, which is also the folder of
// the server on the host (see scripts/assemble.js).
//
// `next/og` fetches a font from Google for a character its fonts lack, and a picture from a CDN
// for an emoji, and has no setting to turn that off. So the card only draws characters that
// these files have (`drawable`), and the module reads their tables to know which.

/** The weights the cards use. */
export const fontWeights = [400, 500, 600, 700] as const

export type FontWeight = (typeof fontWeights)[number]

// Each subset has a name of its own, so the drawing falls back from one to the other.
const subsets = [
  { family: 'Atkinson', file: 'latin' },
  { family: 'AtkinsonExt', file: 'latin-ext' },
] as const

/** The value of `fontFamily` on a card. */
export const fontFamily = subsets.map(({ family }) => family).join(', ')

type Loaded = {
  fonts: { data: Buffer; name: string; style: 'normal'; weight: FontWeight }[]
  widths: Map<FontWeight, Widths>
}

/** The advance width of each character a file has, as a part of the size of the text. */
type Widths = Map<number, number>

let loaded: Loaded | undefined

/**
 * A text with only characters the fonts have. A letter we lack loses its accent; anything else
 * we lack, emoji too, is left out. A soft hyphen is left out, so it never shows.
 */
export function drawable(text: string) {
  const { widths } = shareFonts()
  const has = (character: string) =>
    !/\p{Extended_Pictographic}/u.test(character) &&
    [...widths.values()].every((known) => known.has(character.codePointAt(0) ?? 0))

  return [...text.normalize('NFC').replaceAll('\u00ad', '')]
    .map((character) => {
      if (has(character)) {
        return character
      }

      const plain = character.normalize('NFD').replaceAll(/\p{Mark}/gu, '')

      return [...plain].every(has) ? plain : ''
    })
    .join('')
}

/** The fonts for `next/og` and the widths of their characters; throws without the files. */
export function shareFonts(): Loaded {
  if (loaded !== undefined) {
    return loaded
  }

  const fonts: Loaded['fonts'] = []
  const widths: Loaded['widths'] = new Map()

  for (const weight of fontWeights) {
    const all: Widths = new Map()

    for (const { family, file } of subsets) {
      const data = readFileSync(
        path.join(process.cwd(), 'share-fonts', `atkinson-hyperlegible-next-${file}-${weight}-normal.woff`),
      )

      for (const [code, width] of widthsOf(data)) {
        if (!all.has(code)) {
          all.set(code, width)
        }
      }
      fonts.push({ data, name: family, style: 'normal', weight })
    }
    widths.set(weight, all)
  }

  loaded = { fonts, widths }

  return loaded
}

/** The width of a text of `drawable` characters in pixels. */
export function textWidth(text: string, size: number, weight: FontWeight) {
  const widths = shareFonts().widths.get(weight)

  return [...text].reduce((total, character) => total + (widths?.get(character.codePointAt(0) ?? 0) ?? 0), 0) * size
}

/** The tables of a WOFF file (version 1), unpacked. */
function tablesOf(data: Buffer) {
  const tables = new Map<string, Buffer>()

  for (let index = 0; index < data.readUInt16BE(12); index += 1) {
    const entry = 44 + index * 20
    const offset = data.readUInt32BE(entry + 4)
    const packed = data.readUInt32BE(entry + 8)
    const length = data.readUInt32BE(entry + 12)
    const part = data.subarray(offset, offset + packed)

    tables.set(data.toString('latin1', entry, entry + 4), packed < length ? inflateSync(part) : part)
  }

  return tables
}

/** Which characters a font has, from its `cmap`, with their widths from `hmtx`. */
function widthsOf(data: Buffer): Widths {
  const tables = tablesOf(data)
  const table = (name: string) => {
    const found = tables.get(name)

    if (found === undefined) {
      throw new Error(`A font of the share images has no table ${name}.`)
    }

    return found
  }
  const unitsPerEm = table('head').readUInt16BE(18)
  const metrics = table('hhea').readUInt16BE(34)
  const hmtx = table('hmtx')
  const cmap = table('cmap')
  const widths: Widths = new Map()
  const add = (code: number, glyph: number) => {
    if (glyph !== 0) {
      widths.set(code, hmtx.readUInt16BE(Math.min(glyph, metrics - 1) * 4) / unitsPerEm)
    }
  }

  for (let index = 0; index < cmap.readUInt16BE(2); index += 1) {
    const offset = cmap.readUInt32BE(4 + index * 8 + 4)
    const format = cmap.readUInt16BE(offset)

    if (format === 4) {
      // Segments of the basic plane: parallel lists of ends, starts, deltas and offsets.
      const length = cmap.readUInt16BE(offset + 6)
      const ends = offset + 14
      const starts = ends + length + 2
      const deltas = starts + length
      const ranges = deltas + length

      for (let segment = 0; segment < length; segment += 2) {
        const end = cmap.readUInt16BE(ends + segment)
        const start = cmap.readUInt16BE(starts + segment)
        const delta = cmap.readUInt16BE(deltas + segment)
        const range = cmap.readUInt16BE(ranges + segment)

        for (let code = start; code <= end && code !== 0xffff; code += 1) {
          if (range === 0) {
            add(code, (code + delta) & 0xffff)
          } else {
            const glyph = cmap.readUInt16BE(ranges + segment + range + (code - start) * 2)

            add(code, glyph === 0 ? 0 : (glyph + delta) & 0xffff)
          }
        }
      }
    } else if (format === 12) {
      for (let group = 0; group < cmap.readUInt32BE(offset + 12); group += 1) {
        const entry = offset + 16 + group * 12
        const start = cmap.readUInt32BE(entry)

        for (let code = start; code <= cmap.readUInt32BE(entry + 4); code += 1) {
          add(code, cmap.readUInt32BE(entry + 8) + code - start)
        }
      }
    }
  }

  return widths
}

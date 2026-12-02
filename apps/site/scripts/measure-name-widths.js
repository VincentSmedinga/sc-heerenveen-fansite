// Measures how wide each letter of the text font is, for the names in the chart Seizoen voor
// seizoen (the head coaches), and writes the widths to src/name-widths.json. The site works out
// on the server in which row of the chart each name stands (see src/name-rows.ts), and that
// needs the width of a name before any browser has seen it. A table of the width of every
// letter gives it, without a dependency and without a request to a third party. Run it again
// only when the font or its version changes:
//
//   pnpm --filter site measure-name-widths
//
// It loads the font file of the design system (Atkinson Hyperlegible Next, normal and italic,
// at the weight of the names) in the Chromium that Playwright already installed, and asks the
// browser for the width of each letter at 1000 pixels. A width in the table is in thousandths
// of an em, so a name of 12 pixels is as wide as its letters add up to, times 0.012. Nothing is
// measured between two letters (kerning), so the check at the end compares the sum with the
// real width of some names and prints the difference for each: kerning makes a name narrower by
// 0.1 em at most and wider by 0.01 em, so the sum is a safe width, and src/name-rows.ts keeps a
// gap of its own.
import { chromium } from '@playwright/test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** The weight of the names: `--hf-body-font-weight` of the design system. */
const weight = 400

/** Every letter a name has: ASCII, Latin-1, Latin Extended-A, the apostrophe and dashes. */
const characters = [...range(0x20, 0x7e), ...range(0xa0, 0xff), ...range(0x100, 0x17f), '‐', '–', '‘', '’'].map(
  (code) => (typeof code === 'number' ? String.fromCodePoint(code) : code),
)

function range(from, to) {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index)
}

/** Names with their letters side by side, to see what leaving out the kerning costs. */
const samples = [
  'Van Persie',
  'Olde Riekerink',
  'Van Wonderen',
  'De Haan',
  'Tobiassen',
  'Lodeweges',
  'Veldman',
  'Korbach',
  'Verbeek',
  'Sollied',
  'De Jonge',
  'Van Basten',
  'Streppel',
  'Jansen',
  'Brugge',
  'AVAWAT Yoyo',
]

/** The font file of the text, the way the design system loads it. */
function fontFile(style) {
  const require = createRequire(
    path.join(fileURLToPath(new URL('../../../packages/design-system/', import.meta.url)), 'package.json'),
  )
  const directory = path.dirname(require.resolve('@fontsource-variable/atkinson-hyperlegible-next/package.json'))

  return path.join(directory, 'files', `atkinson-hyperlegible-next-latin-wght-${style}.woff2`)
}

async function measure() {
  const folder = mkdtempSync(path.join(tmpdir(), 'name-widths-'))
  const page = path.join(folder, 'index.html')

  try {
    writeFileSync(
      page,
      `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Atkinson; font-style: normal; font-weight: 200 800; src: url('${pathToFileURL(fontFile('normal'))}') format('woff2'); }
@font-face { font-family: Atkinson; font-style: italic; font-weight: 200 800; src: url('${pathToFileURL(fontFile('italic'))}') format('woff2'); }
span { font-family: Atkinson; font-size: 1000px; font-weight: ${weight}; white-space: pre; position: absolute; }
</style><body>`,
    )

    const browser = await chromium.launch()

    try {
      const tab = await browser.newPage()

      await tab.goto(pathToFileURL(page).href)
      await tab.evaluate(async (weight) => {
        await Promise.all(
          [`normal ${weight} 1000px Atkinson`, `italic ${weight} 1000px Atkinson`].map((font) =>
            document.fonts.load(font, 'AaÀ'),
          ),
        )
      }, weight)

      return await tab.evaluate(
        ({ characters, samples }) => {
          const widthOf = (text, style) => {
            const span = document.createElement('span')

            span.style.fontStyle = style
            span.textContent = text
            document.body.append(span)

            const { width } = span.getBoundingClientRect()

            span.remove()

            return width
          }
          const table = {}
          const worst = {}

          for (const style of ['normal', 'italic']) {
            table[style] = Object.fromEntries(
              characters.map((character) => [character, Math.round(widthOf(character, style))]),
            )
            worst[style] = Object.fromEntries(
              samples.map((sample) => {
                const sum = [...sample].reduce((total, character) => total + (table[style][character] ?? 0), 0)

                return [sample, (widthOf(sample, style) - sum) / 1000]
              }),
            )
          }

          return { table, worst }
        },
        { characters, samples },
      )
    } finally {
      await browser.close()
    }
  } finally {
    rmSync(folder, { force: true, recursive: true })
  }
}

const { table, worst } = await measure()
const target = fileURLToPath(new URL('../src/name-widths.json', import.meta.url))

writeFileSync(
  target,
  `${JSON.stringify(
    {
      _: 'Written by scripts/measure-name-widths.js: the width of each letter of Atkinson Hyperlegible Next in thousandths of an em, normal and italic.',
      italic: table.italic,
      normal: table.normal,
    },
    null,
    2,
  )}\n`,
)
console.log(`Wrote ${target}.`)
console.log('The real width of a name minus the sum of its letters, in em:')
console.log(worst)

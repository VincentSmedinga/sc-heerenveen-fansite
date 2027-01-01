import { expect, type Page, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

import { hexOf, readPng } from '../src/read-png'
import { hydrated } from './hydrated'

// The card is drawn 29 rem wide, with the padding it has in the sidebar of a wide screen, in a
// frame of one and a half rem. So the image is 32 rem wide, at twice the size 32 x 16 x 2
// pixels, whatever the window, unless the visitor opened a table that needs more.
const imageWidth = 32 * 16 * 2

/** The fill of the bar under the card: the blue of the header in light and in dark. */
const barColour = { dark: '#05326f', light: '#04214e' }

/** The bar fills the foot of the image, up to both sides and the bottom edge. */
const expectBar = (png: ReturnType<typeof readPng>, colour: string) => {
  for (const x of [0, png.width - 1]) {
    for (const y of [png.height - 1, png.height - 40]) {
      expect(hexOf(png.pixel(x, y)), `pixel ${x}, ${y}`).toBe(colour)
    }
  }
}

const button = (page: Page) => page.getByRole('button', { name: 'Maak een afbeelding van Stand' })

/** The addresses the page asks for, apart from its own and the `data:` and `blob:` ones. */
function watchForeignRequests(page: Page) {
  const foreign: string[] = []

  page.on('request', (request) => {
    const url = request.url()

    if (!url.startsWith(new URL(page.url() === 'about:blank' ? 'http://127.0.0.1' : page.url()).origin)) {
      if (!/^(data|blob):/.test(url)) {
        foreign.push(url)
      }
    }
  })

  return foreign
}

const clubButton = (page: Page) =>
  page.getByRole('button', { name: 'Maak een afbeelding van Toeschouwers tegen Testdorp FC' })

/** The card with that button, whose table of every home match sits in an uitklapper. */
const clubCard = (page: Page) => page.locator('.hf-card').filter({ has: clubButton(page) })

/**
 * The longest name of a competition that the data holds, in every row of the card. The made-up
 * matches are all in the Eredivisie, which is too short to make a table wider than its card.
 */
const giveLongCompetitions = (page: Page) =>
  clubCard(page).evaluate((card) => {
    for (const row of card.querySelectorAll('tbody tr')) {
      row.querySelector('td')!.textContent = 'Play-offs voor de UEFA Conference League'
    }
  })

/** Opens the uitklapper, and "Toon meer" where the screen has that button. */
const openTheTable = async (page: Page) => {
  await clubCard(page).locator('summary').click()

  const more = clubCard(page).getByRole('button', { name: /^Toon meer/ })

  if (await more.isVisible()) {
    await more.click()
  }
}

/** What the browser can tell of the stage while the image is shared. */
const measureStage = (page: Page) =>
  page.locator('.hf-card-share-stage').evaluate((stage) => {
    const broken: string[] = []
    const walker = document.createTreeWalker(stage.querySelector('.hf-card')!, NodeFilter.SHOW_TEXT)

    // A word ends at a space or after a hyphen, so a word on two lines is broken in the middle.
    while (walker.nextNode()) {
      const node = walker.currentNode as Text

      if (!node.parentElement!.closest('th, td') || node.parentElement!.closest('.hf-visually-hidden')) {
        continue
      }

      for (const word of node.data.matchAll(/[^\s-]+-?/g)) {
        const range = document.createRange()
        range.setStart(node, word.index)
        range.setEnd(node, word.index + word[0].length)

        if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1) {
          broken.push(word[0])
        }
      }
    }

    return {
      // The two parts of the bar under the card: the name in two lines, and what is beside it.
      bar: (() => {
        const name = stage.querySelector('.hf-card-share-name')!
        const source = stage.querySelector('.hf-card-share-source')!
        const range = document.createRange()
        range.selectNodeContents(name)

        return {
          nameLines: new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size,
          overlap: name.getBoundingClientRect().right > source.getBoundingClientRect().left,
        }
      })(),
      broken,
      cut: [...stage.querySelectorAll('.hf-table-scroll')].filter((block) => block.scrollWidth > block.clientWidth)
        .length,
      headers: [...stage.querySelectorAll('thead th')]
        .filter((header) => getComputedStyle(header).display !== 'none')
        .map((header) => header.textContent),
      // Where the stage ends: at 0 or before it, nobody sees it.
      right: stage.getBoundingClientRect().right,
    }
  })

// The unit tests can't see this: it needs a browser that draws the card, with the fonts and the
// styles of the real page, under the content security policy of the site.
test.describe('the image of a card on /wedstrijden', () => {
  test('is downloaded as a PNG of the card with its strip, without a request to another domain', async ({ page }) => {
    // A browser without file sharing, so the download is the way out.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { value: undefined })
    })
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/wedstrijden')
    const foreign = watchForeignRequests(page)
    const violations: string[] = []

    page.on('console', (message) => {
      if (message.text().includes('Content Security Policy')) {
        violations.push(message.text())
      }
    })

    const download = page.waitForEvent('download')

    await button(page).click()

    const file = await download

    expect(file.suggestedFilename()).toMatch(/^sc-heerenveen-stand-\d{4}-\d{2}-\d{2}\.png$/)

    const png = readPng(await readFile(await file.path()))
    const colours = new Set<string>()

    expect(png.width).toBe(imageWidth)
    expect(png.height).toBeGreaterThan(300)
    expectBar(png, barColour.light)

    // Not an empty image: a pixel every so often holds more than one colour.
    for (let y = 0; y < png.height; y += 7) {
      for (let x = 0; x < png.width; x += 7) {
        colours.add(hexOf(png.pixel(x, y)))
      }
    }

    expect(colours.size).toBeGreaterThan(5)
    await expect(page.getByRole('status').filter({ hasText: 'Afbeelding is klaar' })).toHaveCount(1)
    expect(foreign).toEqual([])
    expect(violations).toEqual([])
  })

  test('has the bar in the lighter blue in dark', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { value: undefined })
    })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/wedstrijden')

    const download = page.waitForEvent('download')

    await button(page).click()

    expectBar(readPng(await readFile(await (await download).path())), barColour.dark)
  })

  test('is shared with the share sheet where the browser can share files, and a closed sheet is no error', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const shared: { files: number; title: string | undefined }[] = []
      let cancel = false

      Object.assign(window, { cancelShare: () => (cancel = true), shared })
      navigator.canShare = () => true
      navigator.share = (data) => {
        shared.push({ files: data?.files?.length ?? 0, title: data?.title })

        return cancel ? Promise.reject(new DOMException('Cancelled', 'AbortError')) : Promise.resolve()
      }
    })
    await page.goto('/wedstrijden')

    await button(page).click()
    await expect(page.getByRole('status').filter({ hasText: 'Afbeelding is klaar' })).toHaveCount(1)
    expect(await page.evaluate(() => (window as unknown as { shared: unknown[] }).shared)).toEqual([
      { files: 1, title: 'Stand' },
    ])

    await page.evaluate(() => (window as unknown as { cancelShare: () => void }).cancelShare())
    await button(page).click()
    await expect(page.getByRole('status').filter({ hasText: 'Afbeelding is klaar' })).toHaveCount(0)
    await expect(page.getByText('Het maken van de afbeelding is niet gelukt.')).toHaveCount(0)
    await expect(button(page)).not.toHaveAttribute('aria-disabled', 'true')
  })

  test('has a button on the five statistics cards that have facts, and on no other card', async ({ page }) => {
    await page.goto('/wedstrijden')

    await expect(button(page)).toBeVisible()
    await expect(page.getByRole('button', { name: /^Maak een afbeelding van / })).not.toHaveCount(0)
    await expect(page.getByRole('button', { name: /^Maak een afbeelding van (Programma|Uitslagen)$/ })).toHaveCount(0)

    await page.goto('/')
    await expect(page.getByRole('button', { name: /^Maak een afbeelding van / })).toHaveCount(0)
  })
})

test.describe('the image of a card with a table in an uitklapper', () => {
  for (const width of [390, 1280]) {
    test(`is as wide as the opened table needs, with whole words and every column, at ${width} pixels`, async ({
      page,
    }) => {
      // A share sheet that stays open, so the stage stays in the page to be measured.
      await page.addInitScript(() => {
        navigator.canShare = () => true
        navigator.share = async (data) => {
          const bytes = new Uint8Array(await data!.files![0]!.arrayBuffer())

          Object.assign(window, { shared: Array.from(bytes) })
          await new Promise(() => {})
        }
      })
      await page.setViewportSize({ height: 800, width })
      await page.goto('/tegenstanders/testdorp-fc')
      await hydrated(page)
      await openTheTable(page)
      await giveLongCompetitions(page)

      const pageSize = () =>
        clubCard(page).evaluate((card) => [
          document.documentElement.scrollWidth,
          document.documentElement.scrollHeight,
          card.getBoundingClientRect().width,
          card.getBoundingClientRect().height,
        ])
      const before = await pageSize()

      await clubButton(page).click()
      await page.waitForFunction(() => 'shared' in window)

      expect(await pageSize()).toEqual(before)

      const stage = await measureStage(page)

      expect(stage.broken).toEqual([])
      expect(stage.cut).toBe(0)
      expect(stage.headers).toEqual(['Wedstrijd', 'Competitie', 'Aantal'])
      expect(stage.right).toBeLessThanOrEqual(0)

      const bytes = await page.evaluate(() => (window as unknown as { shared: number[] }).shared)

      expect(stage.bar).toEqual({ nameLines: 2, overlap: false })

      const wide = readPng(Buffer.from(bytes))

      expect(wide.width).toBeGreaterThan(imageWidth)
      expectBar(wide, barColour.light)
    })
  }

  test('is the same image as before once the table is closed again', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { value: undefined })
    })
    // The arrow of the uitklapper turns, and an image taken halfway would differ.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ height: 800, width: 390 })
    await page.goto('/tegenstanders/testdorp-fc')
    await hydrated(page)
    await giveLongCompetitions(page)

    const image = async () => {
      const download = page.waitForEvent('download')

      await clubButton(page).click()

      return readFile(await (await download).path())
    }
    const untouched = await image()

    expect(readPng(untouched).width).toBe(imageWidth)

    await openTheTable(page)
    expect(readPng(await image()).width).toBeGreaterThan(imageWidth)

    await clubCard(page)
      .getByRole('button', { name: /^Toon minder/ })
      .click()
    await clubCard(page).locator('summary').click()

    expect((await image()).equals(untouched)).toBe(true)
  })
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('a card has no button for an image, which would do nothing', async ({ page }) => {
    await page.goto('/wedstrijden')

    await expect(page.getByRole('heading', { name: 'Stand' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Maak een afbeelding van / })).toHaveCount(0)
  })
})

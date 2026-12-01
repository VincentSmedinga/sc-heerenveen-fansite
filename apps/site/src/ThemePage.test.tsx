import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { NoMatchesYet, ThemePage } from './ThemePage'
import { withoutIcons } from './without-icons'

const render = (element: React.ReactElement) => withoutIcons(renderToStaticMarkup(element))

/** The areas of the page, as the custom property has them: the rows between quotes. */
const areasOf = (html: string, name: 'narrow' | 'wide') =>
  [...(new RegExp(`--hf-page-areas-${name}:(.*?);--`).exec(html)?.[1] ?? '').matchAll(/&quot;(.*?)&quot;/g)].map(
    ([, row]) => row,
  )

const figures = [
  { figure: '3', label: 'wedstrijden', note: 'gespeeld' },
  { figure: '1', label: 'zege', note: 'gewonnen' },
]

const column = (label: string, text: string) => ({ cards: <p>{text}</p>, label })

describe('ThemePage', () => {
  it('puts the choices beside the heading and under it on a phone, then the figures, the columns and the credit', () => {
    const html = render(
      <ThemePage
        choices={<p>keuzes</p>}
        credit={<p>bron</p>}
        figures={figures}
        main={column('Breed', 'breed')}
        side={column('Smal', 'smal')}
        theme="Thema"
      />,
    )

    expect(areasOf(html, 'narrow')).toEqual(['head', 'toolbar', 'figures', 'main', 'side', 'credit'])
    expect(areasOf(html, 'wide')).toEqual(['head toolbar', 'figures figures', 'main side', 'credit credit'])
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-side)')

    const places = ['Thema', 'keuzes', 'aria-label="Kerngetallen"', 'breed', 'smal', 'bron'].map((text) =>
      html.indexOf(text),
    )

    expect(places).toEqual([...places].sort((a, b) => a - b))
    expect(places).not.toContain(-1)
  })

  it('puts a line under the key figures in their cell, which is there for the line alone too', () => {
    const main = column('Breed', 'breed')
    const both = render(<ThemePage figures={figures} line={<p>regel</p>} main={main} theme="Thema" />)
    const alone = render(<ThemePage line={<p>regel</p>} main={main} theme="Thema" />)

    expect(both).toMatch(/style="grid-area:figures"><ul aria-label="Kerngetallen".*?<\/ul><p>regel<\/p><\/div>/s)
    expect(areasOf(alone, 'narrow')).toEqual(['head', 'figures', 'main'])
    expect(alone).toContain('style="grid-area:figures"><p>regel</p></div>')
    expect(alone).not.toContain('Kerngetallen')
  })

  it('has a card across the page above two equal columns, and no choices for a page without them', () => {
    const html = render(
      <ThemePage
        columns="equal"
        full={<p>grafiek</p>}
        main={column('Links', 'links')}
        side={column('Rechts', 'rechts')}
        theme="Thema"
      />,
    )

    expect(areasOf(html, 'narrow')).toEqual(['head', 'full', 'main', 'side'])
    expect(areasOf(html, 'wide')).toEqual(['head head', 'full full', 'main side'])
    expect(html).toContain('--hf-page-columns:var(--hf-page-columns-equal)')
    expect(html).not.toContain('hf-page-toolbar')
    expect(html).not.toContain('Kerngetallen')
    expect(html.indexOf('grafiek')).toBeLessThan(html.indexOf('links'))
  })

  it('leaves the place of a second column without cards empty, with no section and no row for it', () => {
    const html = render(<ThemePage columns="equal" main={column('Links', 'links')} theme="Thema" />)

    expect(areasOf(html, 'narrow')).toEqual(['head', 'main'])
    expect(areasOf(html, 'wide')).toEqual(['head head', 'main .'])
    expect(html.match(/<section/g)).toHaveLength(1)
  })

  it('has one heading of level 1, the theme, and a notice in place of the figures and the columns', () => {
    const html = render(<ThemePage choices={<p>keuzes</p>} notice={<p>niets</p>} theme="Thema" />)

    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(areasOf(html, 'narrow')).toEqual(['head', 'toolbar', 'notice'])
    expect(areasOf(html, 'wide')).toEqual(['head toolbar', 'notice notice'])
    expect(html).not.toContain('<section')
  })
})

describe('NoMatchesYet', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-23T13:40:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const notice = (season: string, seasons: string[], allSeasons?: boolean) =>
    render(
      <NoMatchesYet
        {...(allSeasons === undefined ? {} : { allSeasons })}
        competition="all"
        path="/wedstrijden/thema"
        season={season}
        seasons={seasons}
        theme="Thema"
      />,
    )

  const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => href)

  it('leaves out the link to all seasons for a page that has none', () => {
    expect(hrefs(notice('2026/27', ['2026/27', '2025/26'], false))).toEqual(['/wedstrijden/thema/2025-26'])
  })

  it('has no link when there is no season before the current one', () => {
    const html = notice('2026/27', ['2026/27'])

    expect(html).toContain('Van 2026/27 is nog geen wedstrijd gespeeld.')
    expect(hrefs(html)).toEqual([])
  })

  it('says of a season that is over that we have no results, and links only to all seasons', () => {
    const html = notice('2010/11', ['2026/27', '2010/11', '2009/10'])

    expect(html).toContain('Van 2010/11 hebben we geen uitslagen.')
    expect(hrefs(html)).toEqual(['/wedstrijden/thema/alle'])
  })
})

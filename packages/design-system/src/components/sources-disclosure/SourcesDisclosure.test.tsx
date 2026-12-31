import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SourcesDisclosure } from './SourcesDisclosure'

const standings = {
  href: 'https://nl.wikipedia.org/wiki/Eredivisie_2026/27_(mannenvoetbal)',
  name: 'Eredivisie 2026/27',
}

const cup = {
  href: 'https://nl.wikipedia.org/wiki/KNVB_Beker_2026/27_(mannen)',
  name: 'KNVB Beker 2026/27',
}

const props = { readAt: '25 oktober 2026 om 14:05', readAtDateTime: '2026-10-25T12:05:00Z' }

describe('SourcesDisclosure', () => {
  it('names Wikipedia and the licence, the page, the time of reading and the licence of our data', () => {
    const { container } = render(<SourcesDisclosure {...props} pages={[standings]} />)

    expect(container.textContent).toBe(
      'BronnenWikipedia, licentie CC BY-SA 4.0. Pagina: Eredivisie 2026/27. Laatst gelezen op 25 oktober 2026 om 14:05. Onze wedstrijdgegevens zijn ook CC BY-SA 4.0.',
    )
  })

  it('leaves out the time of reading when it is not known, and keeps the rest', () => {
    const { container } = render(<SourcesDisclosure data="spelersgegevens" pages={[standings]} />)

    expect(container.textContent).toBe(
      'BronnenWikipedia, licentie CC BY-SA 4.0. Pagina: Eredivisie 2026/27. Onze spelersgegevens zijn ook CC BY-SA 4.0.',
    )
    expect(container.querySelector('time')).toBeNull()
  })

  it('is a closed details with a summary that says "Bronnen" and holds no link', () => {
    const { container } = render(<SourcesDisclosure {...props} pages={[standings]} />)
    const details = container.firstElementChild as HTMLDetailsElement
    const summary = details.querySelector('summary')

    expect(details.tagName).toBe('DETAILS')
    expect(details.open).toBe(false)
    expect(summary?.textContent).toBe('Bronnen')
    expect(summary?.querySelector('a')).toBeNull()
  })

  it('is closed for many pages too, and stays closed unless it is told to open', () => {
    const many = [
      standings,
      cup,
      { href: 'https://nl.wikipedia.org/wiki/Eredivisie_2025/26', name: 'Eredivisie 2025/26' },
    ]
    const { container, rerender } = render(<SourcesDisclosure {...props} pages={[many[0]!, ...many.slice(1)]} />)

    expect((container.firstElementChild as HTMLDetailsElement).open).toBe(false)

    rerender(<SourcesDisclosure {...props} open pages={[standings]} />)

    expect((container.firstElementChild as HTMLDetailsElement).open).toBe(true)
  })

  it('has an arrow that is hidden from a screen reader, so the words are the only name', () => {
    const { container } = render(<SourcesDisclosure {...props} pages={[standings]} />)
    const icon = container.querySelector('summary svg')

    expect(icon?.getAttribute('aria-hidden')).toBe('true')
  })

  it('names our own data after the pages it is given, such as the squad', () => {
    const { container } = render(<SourcesDisclosure {...props} data="selectiegegevens" pages={[standings]} />)

    expect(container.textContent).toContain('. Onze selectiegegevens zijn ook CC BY-SA 4.0.')
    expect(container.textContent).not.toContain('wedstrijdgegevens')
  })

  it('links to the licence and the page, and not to the history of the page', () => {
    render(<SourcesDisclosure {...props} pages={[standings]} />)

    expect(screen.getByRole('link', { name: 'CC BY-SA 4.0' }).getAttribute('href')).toBe(
      'https://creativecommons.org/licenses/by-sa/4.0/deed.nl',
    )
    expect(screen.getByRole('link', { name: 'Eredivisie 2026/27' }).getAttribute('href')).toBe(standings.href)
    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(screen.queryByText('geschiedenis')).toBeNull()
  })

  it('gives every link a name of its own, also with more than one page', () => {
    render(<SourcesDisclosure {...props} pages={[standings, cup]} />)
    const names = screen.getAllByRole('link').map((link) => link.getAttribute('aria-label') ?? link.textContent)

    expect(names).toEqual(['CC BY-SA 4.0', 'Eredivisie 2026/27', 'KNVB Beker 2026/27'])
    expect(new Set(names).size).toBe(names.length)
  })

  it('says "pagina’s" for more than one page', () => {
    const { container } = render(<SourcesDisclosure {...props} pages={[standings, cup]} />)

    expect(container.textContent).toContain('Pagina’s: Eredivisie 2026/27, KNVB Beker 2026/27. Laatst gelezen')
  })

  it('puts the time of reading in a time element with the machine value', () => {
    render(<SourcesDisclosure {...props} pages={[standings]} />)
    const time = screen.getByText('25 oktober 2026 om 14:05')

    expect(time.tagName).toBe('TIME')
    expect(time.getAttribute('datetime')).toBe('2026-10-25T12:05:00Z')
  })

  it('is in the style of small text, passes other props on and adds its class to a given one', () => {
    const { container } = render(<SourcesDisclosure {...props} className="extra" id="bron" pages={[standings]} />)

    expect(container.firstElementChild?.tagName).toBe('DETAILS')
    expect(container.firstElementChild?.className).toBe('hf-meta hf-sources-disclosure extra')
    expect(container.firstElementChild?.id).toBe('bron')
  })

  it('gathers the pages of a season on one line above ten pages, each link keeping its full name', () => {
    const season = (start: number) => `${start}/${String(start + 1).slice(-2)}`
    const pages = Array.from({ length: 6 }, (_, index) => season(2020 + index)).flatMap((name) => [
      { href: `https://nl.wikipedia.org/wiki/E_${name}`, name: `Eredivisie ${name}` },
      { href: `https://nl.wikipedia.org/wiki/K_${name}`, name: `KNVB Beker ${name}` },
    ])
    const { container } = render(<SourcesDisclosure {...props} pages={[pages[0]!, ...pages.slice(1)]} />)
    const text = container.querySelector('details p')?.textContent ?? ''

    expect(text).toContain('Pagina’s: 2020/21: Eredivisie, KNVB Beker; 2021/22: Eredivisie, KNVB Beker;')
    expect(screen.getAllByRole('link', { name: 'KNVB Beker 2025/26' })).toHaveLength(1)
    expect(container.querySelectorAll('details p a')).toHaveLength(13)
  })

  it('puts a page without a season in front and keeps what follows the season in the label', () => {
    const seasons = Array.from({ length: 10 }, (_, index) => `${2010 + index}/${11 + index}`)
    const pages = seasons.map((name) => ({
      href: `https://nl.wikipedia.org/wiki/E_${name}`,
      name: `Eredivisie ${name}`,
    }))
    const { container } = render(
      <SourcesDisclosure
        {...props}
        pages={[
          ...(pages as [(typeof pages)[number], ...typeof pages]),
          { href: 'https://nl.wikipedia.org/wiki/Jan_Proef', name: 'Jan Proef' },
          { href: 'https://en.wikipedia.org/wiki/S', name: 'Selectie 2019/20 (Engelse Wikipedia)' },
          { href: 'https://en.wikipedia.org/wiki/C', name: 'UEFA Cup 2019/20, groepsfase' },
        ]}
      />,
    )
    const text = container.querySelector('details p')?.textContent ?? ''

    expect(text).toContain('Pagina’s: Jan Proef; 2010/11: Eredivisie; 2011/12: Eredivisie;')
    expect(text).toContain('2019/20: Eredivisie, Selectie (Engelse Wikipedia), UEFA Cup, groepsfase.')
    expect(screen.getByRole('link', { name: 'Selectie 2019/20 (Engelse Wikipedia)' })).not.toBeNull()
  })

  it('keeps a flat list for ten pages or fewer, and for names without a season', () => {
    const flat = Array.from({ length: 11 }, (_, index) => ({
      href: `https://nl.wikipedia.org/wiki/P${index}`,
      name: `Pagina ${index}`,
    }))
    const { container } = render(<SourcesDisclosure {...props} pages={[flat[0]!, ...flat.slice(1)]} />)

    expect(container.querySelector('details p')?.textContent).toContain('Pagina 0, Pagina 1, Pagina 2')
  })

  it('says in the fold that the editors entered some of the data, and only then', () => {
    const { container, rerender } = render(<SourcesDisclosure {...props} pages={[standings]} />)

    expect(container.textContent).not.toContain('onze redactie')

    rerender(<SourcesDisclosure {...props} edited pages={[standings]} />)

    expect(container.querySelector('details p')?.textContent).toContain(
      'Enkele gegevens heeft onze redactie zelf ingevuld of aangepast.',
    )
    expect(container.children).toHaveLength(1)
  })

  it('puts the sentence about a second source after the licence, and only when it is given', () => {
    const { container, rerender } = render(<SourcesDisclosure {...props} pages={[standings]} />)

    expect(container.textContent).not.toContain('Tweede bron')

    rerender(
      <SourcesDisclosure {...props} data="uitslagen" otherSource="Tweede bron: iets anders." pages={[standings]} />,
    )

    expect(container.querySelector('details p')?.textContent).toMatch(
      /Onze uitslagen zijn ook CC BY-SA 4\.0\. Tweede bron: iets anders\.$/u,
    )
    expect(container.querySelector('summary')?.textContent).toBe('Bronnen')
  })

  it('puts the archive before the second source, and the editors after it', () => {
    const { container } = render(
      <SourcesDisclosure {...props} archive edited otherSource="Tweede bron." pages={[standings]} />,
    )

    expect(container.querySelector('details p')?.textContent).toMatch(
      /Oudere wedstrijden komen van de sc Heerenveen Fansite\. Tweede bron\. Enkele gegevens heeft onze redactie zelf ingevuld of aangepast\.$/u,
    )
  })

  it('says in the fold that some players come from Wikidata, with the licence, and only then', () => {
    const { container, rerender } = render(<SourcesDisclosure {...props} pages={[standings]} />)

    expect(container.textContent).not.toContain('Wikidata')

    rerender(<SourcesDisclosure {...props} pages={[standings]} wikidata />)

    const link = screen.getByRole('link', { name: 'Wikidata' })

    expect(link.getAttribute('href')).toBe('https://www.wikidata.org/')
    expect(container.querySelector('details p')?.textContent).toContain('Enkele spelers komen van Wikidata (CC0).')
  })

  it('says only "Bron: Wikipedia" in the short form, with no link and no time', () => {
    const { container } = render(<SourcesDisclosure compact />)

    expect(container.textContent).toBe('Bron: Wikipedia')
    expect(container.firstElementChild?.tagName).toBe('P')
    expect(screen.queryAllByRole('link')).toHaveLength(0)
    expect(container.querySelector('time')).toBeNull()
    expect(container.firstElementChild?.className).toBe('hf-meta hf-sources-disclosure')
  })

  it('says what the short form puts before Wikipedia when it is told, and nothing else changes', () => {
    const { container } = render(<SourcesDisclosure compact lead="Gegevens van" />)

    expect(container.textContent).toBe('Gegevens van Wikipedia')
    expect(container.firstElementChild?.className).toBe('hf-meta hf-sources-disclosure')
  })

  it('needs pages in the full form and none in the short form', () => {
    // @ts-expect-error The short form has no pages.
    const withPages = <SourcesDisclosure compact pages={[standings]} />

    expect(withPages).toBeTruthy()
  })

  it('has no name for our data in the short form', () => {
    // @ts-expect-error The short form has no sentence about our data.
    const withData = <SourcesDisclosure compact data="selectiegegevens" />

    expect(withData).toBeTruthy()
  })

  it('needs at least one page', () => {
    // @ts-expect-error A credit without a page credits nothing.
    const element = <SourcesDisclosure {...props} pages={[]} />

    expect(element).toBeTruthy()
  })

  it('names the archive of the old fansite next to Wikipedia when it is asked to', () => {
    const { container } = render(<SourcesDisclosure {...props} archive pages={[standings]} />)

    expect(container.querySelector('summary')?.textContent).toBe('Bronnen')
    expect(container.querySelector('details p')?.textContent).toContain(
      'Oudere wedstrijden komen van de sc Heerenveen Fansite.',
    )
  })

  it('names the archive in the short form too, after any lead', () => {
    const { container, rerender } = render(<SourcesDisclosure archive compact />)

    expect(container.textContent).toBe('Bron: Wikipedia en sc Heerenveen Fansite')

    rerender(<SourcesDisclosure archive compact lead="Gegevens van" />)

    expect(container.textContent).toBe('Gegevens van Wikipedia en sc Heerenveen Fansite')
  })

  it('puts a second source with its link in the fold', () => {
    const { container } = render(
      <SourcesDisclosure
        {...props}
        otherSource={
          <>
            Ook van <a href="https://www.rsssf.org/">RSSSF</a>.
          </>
        }
        pages={[standings]}
      />,
    )

    expect(container.querySelector('details p')?.textContent).toContain('CC BY-SA 4.0. Ook van RSSSF.')
    expect(container.querySelector('a[href="https://www.rsssf.org/"]')?.textContent).toBe('RSSSF')
  })

  it('says nothing about the archive without it', () => {
    const { container } = render(<SourcesDisclosure {...props} pages={[standings]} />)

    expect(container.textContent).not.toContain('archief')
  })
})

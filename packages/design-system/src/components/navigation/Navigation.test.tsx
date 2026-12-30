import type { ReactNode } from 'react'

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { exampleLongMenu, exampleMenuAt } from '../../docs/ExamplePage'
import { Navigation } from './Navigation'
import { NavigationBar } from './NavigationBar'

const items = [
  { current: true, href: '/nieuws', label: 'Nieuws' },
  { external: true, href: '/forum', label: 'Forum' },
  { href: '/uitslagen', label: 'Uitslagen' },
]

describe('Navigation', () => {
  it('is a nav with a name for screen readers', () => {
    render(<Navigation items={items} label="Hoofdmenu" />)

    expect(screen.getByRole('navigation', { name: 'Hoofdmenu' }).tagName).toBe('NAV')
  })

  it('gives two navigations on one page names of their own', () => {
    render(
      <>
        <Navigation items={items} label="Hoofdmenu" />
        <Navigation items={items} label="Onderaan de pagina" />
      </>,
    )

    expect(screen.getByRole('navigation', { name: 'Hoofdmenu' })).toBeTruthy()
    expect(screen.getByRole('navigation', { name: 'Onderaan de pagina' })).toBeTruthy()
  })

  it('holds a list of links, named by their text', () => {
    render(<Navigation items={items} label="Hoofdmenu" />)
    const list = within(screen.getByRole('navigation')).getByRole('list')

    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Nieuws', 'Forum', 'Uitslagen'])
    expect(screen.getByRole('link', { name: 'Forum' }).getAttribute('href')).toBe('/forum')
  })

  it('draws the icon for a link to another site behind the text of an external item, and nowhere else', () => {
    render(<Navigation items={items} label="Hoofdmenu" />)
    const forum = screen.getByRole('link', { name: 'Forum' })
    const icon = forum.querySelector('svg')

    expect(document.querySelectorAll('svg')).toHaveLength(1)
    expect(icon?.parentElement).toBe(forum)
    expect(icon?.previousSibling?.textContent).toBe('Forum')
    expect(icon?.nextSibling).toBeNull()
    expect(screen.getByRole('link', { name: 'Nieuws' }).querySelector('svg')).toBeNull()
    expect(screen.getByRole('link', { name: 'Uitslagen' }).querySelector('svg')).toBeNull()
  })

  it('hides the icon from assistive technology and takes the colour of the text', () => {
    render(<Navigation items={items} label="Hoofdmenu" />)
    const icon = screen.getByRole('link', { name: 'Forum' }).querySelector('svg')

    expect(icon?.getAttribute('aria-hidden')).toBe('true')
    expect(icon?.getAttribute('focusable')).toBe('false')
    expect(icon?.getAttribute('stroke')).toBe('currentColor')
    expect(icon?.textContent).toBe('')
    // The icon is no tab stop of its own, and the link keeps its name.
    expect(screen.getAllByRole('link')).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'Forum' }).textContent).toBe('Forum')
  })

  it('draws the icon itself: nothing in it points to another file or address', () => {
    render(<Navigation items={items} label="Hoofdmenu" />)
    const icon = document.querySelector('svg')

    expect(icon?.outerHTML).not.toMatch(/(href|src)=|https?:|url\(/)
  })

  it('draws no icon when external is false', () => {
    render(<Navigation items={[{ external: false, href: '/forum', label: 'Forum' }]} label="Hoofdmenu" />)

    expect(document.querySelector('svg')).toBeNull()
  })

  it('marks only the link to the current page with aria-current="page"', () => {
    render(<Navigation items={items} label="Hoofdmenu" />)

    expect(screen.getByRole('link', { name: 'Nieuws' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Forum' }).hasAttribute('aria-current')).toBe(false)
    expect(screen.getByRole('link', { name: 'Uitslagen' }).hasAttribute('aria-current')).toBe(false)
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(1)
  })

  it.each(['Nieuws', 'Forum'] as const)('marks only %s when that is the current page', (page) => {
    render(<Navigation items={exampleMenuAt(page)} label="Hoofdmenu" />)

    expect(screen.getByRole('link', { current: 'page' }).textContent).toBe(page)
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(1)
  })

  it('gives every link the class that the look of the menu hangs on, also the current one', () => {
    render(<Navigation appearance="header" items={items} label="Hoofdmenu" />)
    const links = within(screen.getByRole('navigation')).getAllByRole('link')

    expect(links.map((link) => link.className)).toEqual(Array(3).fill('hf-navigation-link'))
    expect(screen.getByRole('link', { current: 'page' }).className).toBe('hf-navigation-link')
  })

  it('is the plain row of links without an appearance, and the main menu of the header with one', () => {
    const { rerender } = render(<Navigation items={items} label="Hoofdmenu" />)

    expect(screen.getByRole('navigation').className).toBe('hf-navigation')
    expect(screen.getByRole('list').hasAttribute('role')).toBe(false)

    rerender(<Navigation appearance="header" items={items} label="Hoofdmenu" />)

    expect(screen.getByRole('navigation').className).toBe('hf-navigation hf-navigation-header')
    expect(screen.getByRole('list').getAttribute('role')).toBe('list')
    expect(screen.getAllByRole('listitem').map((item) => item.getAttribute('role'))).toEqual(Array(3).fill('listitem'))
  })

  it('marks no link when the visitor is on none of them', () => {
    render(<Navigation items={items.map(({ href, label }) => ({ href, label }))} label="Hoofdmenu" />)

    expect(document.querySelectorAll('[aria-current]')).toHaveLength(0)
  })

  it('keeps the other attributes and adds a class to its own', () => {
    render(<Navigation className="extra" id="menu" items={items} label="Hoofdmenu" />)
    const nav = screen.getByRole('navigation')

    expect(nav.className).toBe('hf-navigation extra')
    expect(nav.id).toBe('menu')
  })

  it('needs a label, and keeps it when another name is passed in from JavaScript', () => {
    const props = { 'aria-label': 'Iets anders' }
    const elements = [
      // @ts-expect-error A navigation without a name is not allowed.
      <Navigation items={items} />,
    ]
    render(<Navigation {...props} items={items} label="Hoofdmenu" />)

    expect(elements).toHaveLength(1)
    expect(screen.getByRole('navigation', { name: 'Hoofdmenu' })).toBeTruthy()
  })

  it('sets the links in the header in a size that grows with the window, from 16px at 320px to 18px at 900px', () => {
    const css = readFileSync(join(import.meta.dirname, 'navigation.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')
    const tokens = readFileSync(join(import.meta.dirname, '../../tokens/typography.css'), 'utf8').replace(
      /\/\*.*?\*\//gs,
      '',
    )
    const [, minimum, offset, slope, maximum] =
      tokens.match(/--hf-menu-font-size: clamp\(([\d.]+)rem, ([\d.]+)rem \+ ([\d.]+)vw, ([\d.]+)rem\);/) ?? []

    expect(css).toContain('font-size: var(--hf-menu-font-size);')
    const at = (width: number) => Number(offset) * 16 + (Number(slope) / 100) * width

    expect(Number(minimum) * 16).toBe(16)
    expect(Number(maximum) * 16).toBe(18)
    expect(Math.max(16, at(320))).toBeCloseTo(16, 0)
    expect(at(900)).toBeCloseTo(18, 0)
  })

  it('sets the links in the header in the menu weight and the current page in the heavier one', () => {
    const css = readFileSync(join(import.meta.dirname, 'navigation.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')
    const header = css.slice(css.indexOf('.hf-navigation-header .hf-navigation-link {'))
    const [, link] = header.match(/font-weight: (var\([^)]+\));/) ?? []
    const [, current] = header.match(/\[aria-current='true'\]\) \{\s*font-weight: (var\([^)]+\));/) ?? []

    expect(link).toBe('var(--hf-menu-font-weight)')
    expect(current).toBe('var(--hf-menu-current-font-weight)')
  })
})

describe('Navigation with sub-pages', () => {
  const subitems = [
    { href: '/wedstrijden/programma', label: 'Programma' },
    { href: '/wedstrijden/uitslagen', label: 'Uitslagen' },
    { href: '/wedstrijden/stand', label: 'Stand' },
  ]
  const menu = [
    { href: '/', label: 'Nieuws' },
    { href: '/wedstrijden', label: 'Wedstrijden', subitems },
    { external: true, href: 'https://forum.heerenveen.org', label: 'Forum' },
  ]

  /** The menu with the item or the sub-page that is the current one. */
  const at = (path: string) =>
    menu.map((item) => ({
      ...item,
      current: item.href === path,
      ...(item.subitems === undefined
        ? {}
        : { subitems: item.subitems.map((subitem) => ({ ...subitem, current: subitem.href === path })) }),
    }))

  const renderAt = (path: string) => render(<Navigation appearance="header" items={at(path)} label="Hoofdmenu" />)

  it('shows no nested list on a page that has no sub-pages, and the row stays as it was', () => {
    renderAt('/')

    expect(screen.getAllByRole('list')).toHaveLength(1)
    expect(document.querySelector('.hf-navigation-bar')).toBeNull()
    expect(screen.getAllByRole('link')).toHaveLength(3)
  })

  it('shows the nested list in the item of the page the visitor is on, and in no other item', () => {
    renderAt('/wedstrijden')
    const item = screen.getByRole('link', { name: 'Wedstrijden' }).closest('li')!

    expect(screen.getAllByRole('list')).toHaveLength(2)
    expect(within(item).getAllByRole('list')).toHaveLength(1)
    const bar = item.querySelector('.hf-navigation-bar ul')!

    expect(bar.getAttribute('role')).toBe('list')
    expect(Array.from(bar.children).map((child) => child.getAttribute('role'))).toEqual(Array(3).fill('listitem'))
    expect(
      within(item)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Wedstrijden', 'Programma', 'Uitslagen', 'Stand'])
    expect(screen.getByRole('link', { name: 'Nieuws' }).closest('li')?.querySelector('ul')).toBeNull()
    expect(screen.getByRole('link', { name: 'Forum' }).closest('li')?.querySelector('ul')).toBeNull()
  })

  it('shows the nested list while the visitor is on one of the sub-pages', () => {
    renderAt('/wedstrijden/uitslagen')
    const nested = screen.getByRole('link', { name: 'Wedstrijden' }).closest('li')!.querySelector('ul')

    expect(nested).not.toBeNull()
    expect(within(nested!).getAllByRole('link')).toHaveLength(3)
  })

  it('has the nested list in the li of its item, after the link, with a link for each sub-page, in the order given', () => {
    renderAt('/wedstrijden')
    const item = screen.getByRole('link', { name: 'Wedstrijden' }).closest('li')!
    const nested = item.querySelector('ul')!

    expect(item.firstElementChild).toBe(screen.getByRole('link', { name: 'Wedstrijden' }))
    expect(item.contains(nested)).toBe(true)
    expect(
      within(nested)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href'), link.className]),
    ).toEqual([
      ['Programma', '/wedstrijden/programma', 'hf-navigation-sublink'],
      ['Uitslagen', '/wedstrijden/uitslagen', 'hf-navigation-sublink'],
      ['Stand', '/wedstrijden/stand', 'hf-navigation-sublink'],
    ])
  })

  it('is one landmark with one name for both levels', () => {
    renderAt('/wedstrijden/stand')

    expect(screen.getAllByRole('navigation')).toHaveLength(1)
    expect(screen.getByRole('navigation').getAttribute('aria-label')).toBe('Hoofdmenu')
    expect(document.querySelectorAll('[aria-label]')).toHaveLength(1)
  })

  it('marks the item aria-current="page" when the visitor is on it, and its sub-pages not at all', () => {
    renderAt('/wedstrijden')

    expect(screen.getByRole('link', { name: 'Wedstrijden' }).getAttribute('aria-current')).toBe('page')
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(1)
  })

  it('marks the item aria-current="true" and the sub-page aria-current="page" when the visitor is on a sub-page', () => {
    renderAt('/wedstrijden/uitslagen')

    expect(screen.getByRole('link', { name: 'Wedstrijden' }).getAttribute('aria-current')).toBe('true')
    expect(screen.getByRole('link', { name: 'Uitslagen' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Programma' }).hasAttribute('aria-current')).toBe(false)
    expect(screen.getByRole('link', { name: 'Nieuws' }).hasAttribute('aria-current')).toBe(false)
  })

  it('has never more than one aria-current="page", on any page', () => {
    for (const path of [
      '/',
      '/wedstrijden',
      '/wedstrijden/programma',
      '/wedstrijden/uitslagen',
      '/wedstrijden/stand',
    ]) {
      const { unmount } = renderAt(path)

      expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1)
      unmount()
    }
  })

  it('marks nothing on a page of no item, and shows no nested list', () => {
    renderAt('/zoeken')

    expect(document.querySelectorAll('[aria-current]')).toHaveLength(0)
    expect(screen.getAllByRole('list')).toHaveLength(1)
  })

  it('shows no nested list for an item with an empty list of sub-pages', () => {
    render(
      <Navigation
        appearance="header"
        items={[{ current: true, href: '/wedstrijden', label: 'Wedstrijden', subitems: [] }]}
        label="Hoofdmenu"
      />,
    )

    expect(screen.getAllByRole('list')).toHaveLength(1)
  })

  it('leaves the sub-pages out of a navigation that is not the main menu, such as the one in the footer', () => {
    render(<Navigation items={at('/wedstrijden/stand')} label="Over de site" />)

    expect(screen.getAllByRole('list')).toHaveLength(1)
    expect(screen.getAllByRole('link')).toHaveLength(3)
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(0)
  })

  it('keeps the link of an item first and its sub-pages next, so the focus order is the order in the code', () => {
    renderAt('/wedstrijden')

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Nieuws',
      'Wedstrijden',
      'Programma',
      'Uitslagen',
      'Stand',
      'Forum',
    ])
  })

  describe('with a bar from the caller', () => {
    /** The menu at a path, with the bar of the Wedstrijden item drawn by the caller. */
    const withBar = (path: string, bar: ReactNode) =>
      at(path).map((item) => (item.subitems === undefined ? item : { ...item, bar }))

    const callerBar = (
      <NavigationBar
        subitems={[
          { href: '/wedstrijden/programma?competitie=eredivisie', label: 'Programma' },
          { current: true, href: '/wedstrijden/uitslagen?competitie=eredivisie', label: 'Uitslagen' },
        ]}
      />
    )

    it('draws the bar of the caller instead of the one from the sub-pages, in the same place', () => {
      render(<Navigation appearance="header" items={withBar('/wedstrijden/uitslagen', callerBar)} label="Hoofdmenu" />)

      expect(document.querySelectorAll('.hf-navigation-bar')).toHaveLength(1)
      expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
        '/',
        '/wedstrijden',
        '/wedstrijden/programma?competitie=eredivisie',
        '/wedstrijden/uitslagen?competitie=eredivisie',
        'https://forum.heerenveen.org',
      ])
      expect(screen.getByRole('link', { name: 'Wedstrijden' }).closest('li')!.lastElementChild!.className).toBe(
        'hf-navigation-bar',
      )
    })

    it('still takes the current sub-page and the aria-current of the item from the sub-pages', () => {
      render(<Navigation appearance="header" items={withBar('/wedstrijden/uitslagen', callerBar)} label="Hoofdmenu" />)

      expect(screen.getByRole('link', { name: 'Wedstrijden' }).getAttribute('aria-current')).toBe('true')
      expect(screen.getByRole('link', { name: 'Uitslagen' }).getAttribute('aria-current')).toBe('page')
    })

    it('shows the bar only where the bar from the sub-pages would be, and not on another item', () => {
      render(<Navigation appearance="header" items={withBar('/', callerBar)} label="Hoofdmenu" />)

      expect(document.querySelector('.hf-navigation-bar')).toBeNull()
    })

    it('draws the bar from the sub-pages when the bar is null, and the same markup as NavigationBar does', () => {
      const drawn = render(<Navigation appearance="header" items={at('/wedstrijden/stand')} label="Hoofdmenu" />)
      const fromNull = drawn.container.innerHTML
      drawn.unmount()
      const given = render(
        <Navigation
          appearance="header"
          items={withBar('/wedstrijden/stand', <NavigationBar subitems={at('/wedstrijden/stand')[1]!.subitems!} />)}
          label="Hoofdmenu"
        />,
      )

      expect(given.container.innerHTML).toBe(fromNull)
      expect(fromNull).toContain('hf-navigation-bar')
    })

    it('leaves the bar out of a navigation that is not the main menu', () => {
      render(<Navigation items={withBar('/wedstrijden/uitslagen', callerBar)} label="Over de site" />)

      expect(document.querySelector('.hf-navigation-bar')).toBeNull()
    })
  })

  it('can be the last item that has sub-pages, which the menu row keeps on the right', () => {
    render(
      <Navigation
        appearance="header"
        items={[
          { href: '/', label: 'Nieuws' },
          { current: true, href: '/forum', label: 'Forum', subitems },
        ]}
        label="Hoofdmenu"
      />,
    )
    const last = screen.getByRole('link', { name: 'Forum' }).closest('li')!

    expect(last.parentElement?.lastElementChild).toBe(last)
    expect(last.firstElementChild?.className).toBe('hf-navigation-link')
  })
})

describe('Navigation with the button Meer', () => {
  const longMenu = (current: Parameters<typeof exampleLongMenu>[0] = 'Nieuws') => exampleLongMenu(current)

  const renderMenu = (current?: Parameters<typeof exampleLongMenu>[0]) =>
    render(<Navigation appearance="header" items={longMenu(current)} label="Hoofdmenu" moreLabel="Meer" />)

  const button = () => screen.getByText('Meer').closest('summary')!
  const details = () => button().closest('details')!
  const open = async () => {
    fireEvent.click(button())
    await waitFor(() => expect(button().getAttribute('aria-expanded')).toBe('true'))
  }

  it('has no button with five items, and one with six or more', () => {
    const items = longMenu()
    const { rerender } = render(
      <Navigation appearance="header" items={items.slice(0, 5)} label="Hoofdmenu" moreLabel="Meer" />,
    )

    expect(document.querySelector('summary')).toBeNull()
    expect(screen.getByRole('navigation').className).toBe('hf-navigation hf-navigation-header')

    rerender(<Navigation appearance="header" items={items.slice(0, 6)} label="Hoofdmenu" moreLabel="Meer" />)

    expect(document.querySelectorAll('summary')).toHaveLength(1)
    expect(screen.getByRole('navigation').className).toBe('hf-navigation hf-navigation-header hf-navigation-folded')

    rerender(<Navigation appearance="header" items={items} label="Hoofdmenu" moreLabel="Meer" />)

    expect(document.querySelectorAll('summary')).toHaveLength(1)
  })

  it('has no button without a moreLabel, nor outside the main menu', () => {
    const { rerender } = render(<Navigation appearance="header" items={longMenu()} label="Hoofdmenu" />)

    expect(document.querySelector('summary')).toBeNull()
    expect(document.querySelectorAll('li')).toHaveLength(8)

    rerender(<Navigation items={longMenu()} label="Onderaan de pagina" moreLabel="Meer" />)

    expect(document.querySelector('summary')).toBeNull()
    expect(document.querySelectorAll('li')).toHaveLength(8)
  })

  it('puts the items between the first and the last in the list under the button, in the order given', () => {
    renderMenu()
    const list = details().querySelector('ul')!

    expect(Array.from(list.querySelectorAll('a')).map((link) => link.textContent)).toEqual([
      'Wedstrijden',
      'Spelers',
      'Stadion',
      'Club',
      'Podcasts',
      'Historie',
    ])
    expect(list.getAttribute('role')).toBe('list')
    expect(Array.from(list.children).map((child) => child.getAttribute('role'))).toEqual(Array(6).fill('listitem'))
  })

  it('keeps the first and the last item in the row once, and the others there as well, for the wide screen', () => {
    renderMenu()
    const row = document.querySelector('.hf-navigation-list')!
    const rowItems = Array.from(row.children).filter((child) => child.tagName === 'LI')

    expect(rowItems.map((item) => item.querySelector('a, summary')?.textContent)).toEqual([
      'Nieuws',
      'Wedstrijden',
      'Spelers',
      'Stadion',
      'Club',
      'Podcasts',
      'Historie',
      'Meer',
      'Forum',
    ])
    expect(rowItems.map((item) => item.className)).toEqual([
      '',
      ...Array(6).fill('hf-navigation-wide'),
      'hf-navigation-more',
      '',
    ])
    expect(screen.getAllByRole('link', { name: 'Nieuws' })).toHaveLength(1)
    expect(screen.getAllByRole('link', { name: 'Forum' })).toHaveLength(1)
  })

  it('is one landmark, and its button is the only summary', () => {
    renderMenu()

    expect(screen.getAllByRole('navigation')).toHaveLength(1)
    expect(document.querySelectorAll('summary')).toHaveLength(1)
  })

  it('names the button by its text, and gives it an arrow that is not read out', () => {
    renderMenu()
    const arrow = button().querySelector('svg')

    expect(button().textContent).toBe('Meer')
    expect(arrow?.getAttribute('aria-hidden')).toBe('true')
  })

  it('is closed at first, with aria-expanded and aria-controls on the button for the list', async () => {
    renderMenu()

    expect(details().open).toBe(false)
    await waitFor(() => expect(button().getAttribute('aria-expanded')).toBe('false'))
    expect(button().getAttribute('aria-controls')).toBe(details().querySelector('ul')!.id)
    expect(button().getAttribute('aria-controls')).not.toBe('')
  })

  it('opens and closes with the button, and aria-expanded follows', async () => {
    renderMenu()
    await open()

    expect(details().open).toBe(true)

    fireEvent.click(button())
    await waitFor(() => expect(button().getAttribute('aria-expanded')).toBe('false'))

    expect(details().open).toBe(false)
  })

  it('closes with Escape and puts the focus back on the button', async () => {
    renderMenu()
    await open()
    const link = within(details()).getByRole('link', { name: 'Stadion' })

    link.focus()
    fireEvent.keyDown(link, { key: 'Escape' })

    await waitFor(() => expect(button().getAttribute('aria-expanded')).toBe('false'))
    expect(details().open).toBe(false)
    expect(document.activeElement).toBe(button())
  })

  it('closes with a click on a link in the list', async () => {
    renderMenu()
    await open()
    fireEvent.click(within(details()).getByRole('link', { name: 'Stadion' }))

    await waitFor(() => expect(button().getAttribute('aria-expanded')).toBe('false'))
  })

  it('closes with a click outside the list, and not with a click inside it', async () => {
    renderMenu()
    await open()
    fireEvent.click(details().querySelector('ul')!)

    expect(details().open).toBe(true)

    fireEvent.click(document.body)
    await waitFor(() => expect(button().getAttribute('aria-expanded')).toBe('false'))
  })

  it('closes on another page', async () => {
    const { rerender } = renderMenu('Nieuws')
    await open()

    rerender(<Navigation appearance="header" items={longMenu('Spelers')} label="Hoofdmenu" moreLabel="Meer" />)

    expect(details().open).toBe(false)
  })

  it('marks the current page behind the button in the row and in the list, and nowhere else', () => {
    renderMenu('Spelers')
    const here = screen.getAllByRole('link', { current: 'page' })

    expect(here.map((link) => link.textContent)).toEqual(['Spelers', 'Spelers'])
    expect(here.map((link) => Boolean(link.closest('details')))).toEqual([false, true])
    expect(document.querySelector('.hf-navigation-wide-here')?.textContent).toBe('Spelers')
    expect(document.querySelector('.hf-navigation-more-here')?.textContent).toBe('Spelers')
    expect(document.querySelectorAll('.hf-navigation-wide-here, .hf-navigation-more-here')).toHaveLength(2)
  })

  it('marks no copy when the visitor is on the first or the last item', () => {
    const { rerender } = renderMenu('Nieuws')

    expect(document.querySelectorAll('.hf-navigation-wide-here, .hf-navigation-more-here')).toHaveLength(0)
    expect(screen.getAllByRole('link', { current: 'page' })).toHaveLength(1)

    rerender(<Navigation appearance="header" items={longMenu('Forum')} label="Hoofdmenu" moreLabel="Meer" />)

    expect(document.querySelectorAll('.hf-navigation-wide-here, .hf-navigation-more-here')).toHaveLength(0)
    expect(screen.getAllByRole('link', { current: 'page' })).toHaveLength(1)
  })

  it('gives the sub-pages to the copy in the row, and not to the copy in the list', () => {
    renderMenu('Uitslagen')
    const inRow = document.querySelector('.hf-navigation-wide-here')!

    expect(
      within(inRow as HTMLElement)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Wedstrijden', 'Programma', 'Uitslagen', 'Stand'])
    expect(inRow.querySelector('.hf-navigation-bar')).not.toBeNull()
    expect(document.querySelectorAll('.hf-navigation-bar')).toHaveLength(1)
    expect(details().querySelector('.hf-navigation-bar')).toBeNull()
    expect(details().querySelectorAll('ul')).toHaveLength(1)
    expect(screen.getAllByRole('link', { name: 'Uitslagen' })).toHaveLength(1)
  })

  it('has aria-current="true" on the item and "page" on the sub-page, in both copies of the item', () => {
    renderMenu('Uitslagen')
    const wedstrijden = screen.getAllByRole('link', { name: 'Wedstrijden' })

    expect(wedstrijden.map((link) => link.getAttribute('aria-current'))).toEqual(['true', 'true'])
    expect(screen.getByRole('link', { name: 'Uitslagen' }).getAttribute('aria-current')).toBe('page')
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1)
  })

  it('has aria-current="page" on both copies of an item that has sub-pages and is the current page itself', () => {
    renderMenu('Wedstrijden')

    expect(
      screen.getAllByRole('link', { name: 'Wedstrijden' }).map((link) => link.getAttribute('aria-current')),
    ).toEqual(['page', 'page'])
    expect(document.querySelectorAll('.hf-navigation-bar')).toHaveLength(1)
  })
})

describe('a main menu with scrolls', () => {
  const menu = [
    { href: '/nieuws', label: 'Nieuws', subitems: [{ current: true, href: '/nieuws/podcasts', label: 'Podcasts' }] },
    { href: '/beheer', label: 'Beheer' },
  ]
  const names = () => screen.getAllByRole('link').map((link) => link.textContent)

  it('has its links in the row that scrolls, and the bar of sub-pages after it', () => {
    const { container } = render(<Navigation appearance="header" items={menu} label="Hoofdmenu" scrolls />)
    const nav = screen.getByRole('navigation')

    expect(nav.className).toContain('hf-navigation-scrolls')
    expect(nav.children[0]!.className).toBe('hf-page-shortcuts-row')
    expect(nav.children[1]!.className).toBe('hf-navigation-bar')
    expect(container.querySelector('.hf-navigation-list .hf-navigation-bar')).toBeNull()
    expect(names()).toEqual(['Nieuws', 'Beheer', 'Podcasts'])
    expect(screen.getByRole('link', { name: 'Nieuws' }).getAttribute('aria-current')).toBe('true')
  })

  it('has the sub-pages inside the item of their link without it, and no row', () => {
    const { container } = render(<Navigation appearance="header" items={menu} label="Hoofdmenu" />)

    expect(container.querySelector('.hf-navigation-list > li > .hf-navigation-bar')).not.toBeNull()
    expect(screen.getByRole('navigation').children).toHaveLength(1)
    expect(names()).toEqual(['Nieuws', 'Podcasts', 'Beheer'])
  })

  it('does nothing outside the header', () => {
    render(<Navigation items={menu} label="Hoofdmenu" scrolls />)

    expect(screen.getByRole('navigation').className).not.toContain('hf-navigation-scrolls')
  })
})

describe('a main menu that can reveal items', () => {
  const menu = [
    { href: '/nieuws', label: 'Nieuws', subitems: [{ current: true, href: '/nieuws/podcasts', label: 'Podcasts' }] },
    { href: '/beheer', label: 'Beheer', restricted: true },
    { href: '/forum', label: 'Forum' },
  ]
  const names = () => screen.getAllByRole('link').map((link) => link.textContent)
  const navigation = (reveal: boolean | null) => (
    <Navigation appearance="header" items={menu} label="Hoofdmenu" reveal={reveal} />
  )

  it('has the restricted item and both places of the bar while it is not known who looks', () => {
    const { container } = render(navigation(null))
    const nav = screen.getByRole('navigation')

    expect(nav.className).toContain('hf-navigation-reveals')
    expect(nav.className).not.toContain('hf-navigation-scrolls')
    expect(container.querySelector('li.hf-navigation-restricted a')?.getAttribute('href')).toBe('/beheer')
    expect(container.querySelector('li > .hf-navigation-bar')).not.toBeNull()
    expect(container.querySelector('nav > .hf-navigation-bar')).not.toBeNull()
  })

  it('leaves the item out and has the bar inside its item when the visitor does not get it', () => {
    const { container } = render(navigation(false))

    expect(names()).toEqual(['Nieuws', 'Podcasts', 'Forum'])
    expect(container.querySelector('nav > .hf-navigation-bar')).toBeNull()
  })

  it('scrolls, with the bar after the row, when the visitor gets the item', () => {
    const { container } = render(navigation(true))

    expect(screen.getByRole('navigation').className).toContain('hf-navigation-scrolls')
    expect(screen.getByRole('navigation').className).not.toContain('hf-navigation-reveals')
    expect(names()).toEqual(['Nieuws', 'Beheer', 'Forum', 'Podcasts'])
    expect(container.querySelector('li > .hf-navigation-bar')).toBeNull()
    expect(container.querySelector('.hf-navigation-restricted')).toBeNull()
  })

  it('keeps the same list when that becomes known, so nothing is built anew', () => {
    const { container, rerender } = render(navigation(null))
    const list = container.querySelector('.hf-navigation-list')

    rerender(navigation(false))
    rerender(navigation(true))

    expect(container.querySelector('.hf-navigation-list')).toBe(list)
  })
})

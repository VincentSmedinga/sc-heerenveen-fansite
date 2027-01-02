import type { ReactElement } from 'react'

import { usePathname } from 'next/navigation'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { headerColour } from '../colours'
import RootLayout, { generateViewport, metadata } from './layout'

// A page under Wedstrijden, which has the line "Help mee".
vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => '/wedstrijden') }))
vi.mock('next/server', () => ({ connection: vi.fn(async () => undefined) }))
const requestHeaders = vi.hoisted(() => ({ value: new Headers() }))
const pass = vi.hoisted(() => ({ token: undefined as string | undefined, valid: true }))
vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({ get: () => (pass.token === undefined ? undefined : { value: pass.token }) })),
  headers: vi.fn(async () => requestHeaders.value),
}))
vi.mock('../beheer/access', () => ({
  accessCookieName: 'toegang',
  gateHeader: 'x-fansite-gate',
  hasAccess: vi.fn(async () => pass.valid),
}))
vi.mock('../database', () => ({ getDatabase: () => ({ db: {} }) }))
const theme = vi.hoisted(() => ({ black: false, message: '' }))
vi.mock('../black-theme', () => ({
  currentBlackTheme: vi.fn(async () => (theme.black ? { lastDay: '2999-01-01', message: theme.message } : undefined)),
}))

/** Renders the layout, which is an async component, to markup. */
const render = async (element: ReactElement<Parameters<typeof RootLayout>[0]>) =>
  renderToStaticMarkup(await RootLayout(element.props))

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'local')
})

describe('RootLayout', () => {
  afterEach(() => {
    requestHeaders.value = new Headers()
  })

  it('shows the page of the gate of acceptance with the logo alone, without menus or footer', async () => {
    requestHeaders.value = new Headers({ 'x-fansite-gate': '1' })
    const html = await render(
      <RootLayout shortcuts={<nav aria-label="Balk">Links</nav>} subnav={null}>
        Inhoud
      </RootLayout>,
    )

    expect(html).toContain('class="hf-logo"')
    expect(html).toContain('<div class="hf-page-body">Inhoud</div>')
    expect(html).not.toMatch(/<nav|<footer|<a |aria-label="Help mee"/)
  })

  it('puts the page in a Page.Body, which is a div, between the main menu and the footer, so the page brings the main', async () => {
    const html = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

    expect(html).toMatch(
      /<\/nav><div class="hf-page-body">Inhoud<\/div><section aria-label="Help mee"[^>]*>.*?<\/section><footer/,
    )
    expect(html).not.toContain('<main')
  })

  it('puts the strip for the status bar first on the page, and nothing in the layout takes it off', async () => {
    const html = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

    expect(html).toMatch(/<div aria-hidden="true" class="hf-page-top-edge"><\/div><header/)
    expect(html).not.toMatch(/hf-page-top-edge[^>]*hidden=/)
  })

  it('puts the main menu in its own nav right after the header, outside the banner, in the order of the focus', async () => {
    const html = await render(
      <RootLayout shortcuts={<nav aria-label="Balk">Links</nav>} subnav={null}>
        Inhoud
      </RootLayout>,
    )
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'))

    expect(header).not.toContain('<nav')
    expect(header).toContain('class="hf-logo"')
    expect(html).toMatch(
      /<\/header><nav aria-label="Hoofdmenu" class="hf-navigation hf-navigation-header hf-navigation-reveals">/,
    )
    expect(html.indexOf('</header>')).toBeLessThan(html.indexOf('aria-label="Hoofdmenu"'))
    expect(html.indexOf('aria-label="Hoofdmenu"')).toBeLessThan(html.indexOf('aria-label="Balk"'))
    expect(html.indexOf('aria-label="Balk"')).toBeLessThan(html.indexOf('hf-page-body'))
  })

  it('puts the slot for a bar between the main menu and the Page.Body, outside the main, and nothing there without one', async () => {
    const html = await render(
      <RootLayout shortcuts={<nav aria-label="Balk">Links</nav>} subnav={null}>
        Inhoud
      </RootLayout>,
    )
    const without = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

    expect(html).toMatch(/<\/nav><nav aria-label="Balk">Links<\/nav><div class="hf-page-body">Inhoud<\/div><section /)
    expect(without).not.toContain('aria-label="Balk"')
  })

  it('hands the slot for the bar of Wedstrijden to the main menu, which draws it inside its own nav', async () => {
    vi.mocked(usePathname).mockReturnValue('/wedstrijden')
    const html = await render(
      <RootLayout shortcuts={null} subnav={<div className="hf-navigation-bar">Balk van de slot</div>}>
        Inhoud
      </RootLayout>,
    )
    const menu = html.slice(html.indexOf('aria-label="Hoofdmenu"'), html.indexOf('hf-page-body'))

    expect(menu).toContain('Balk van de slot')
    expect(html.match(/<nav aria-label="Hoofdmenu"/g)).toHaveLength(1)
  })

  it('draws the fixed bar of Nieuws on /nieuws, whatever the slot holds', async () => {
    vi.mocked(usePathname).mockReturnValue('/nieuws')
    const html = await render(
      <RootLayout shortcuts={null} subnav={<div className="hf-navigation-bar">Balk van de slot</div>}>
        Inhoud
      </RootLayout>,
    )

    expect(html).not.toContain('Balk van de slot')
    expect(html).toContain('href="/nieuws/podcasts"')
  })

  it('draws no bar on the home page, and links the logo to it', async () => {
    vi.mocked(usePathname).mockReturnValue('/')
    const html = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

    expect(html).not.toContain('hf-navigation-bar')
    expect(html).not.toContain('href="/nieuws/podcasts"')
    expect(html).toMatch(/<header class="hf-page-header"><a href="\/">/)
  })

  it('loads the script that counts a page view only with the settings of GoatCounter', async () => {
    const element = (
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>
    )

    expect(await render(element)).not.toContain('stats.js')
    vi.stubEnv('SITE_ENV', 'acceptance')
    vi.stubEnv('GOATCOUNTER_URL', 'https://code.goatcounter.com')
    vi.stubEnv('GOATCOUNTER_TOKEN', 'made-up-key')

    const html = await render(element)

    expect(html).toContain('<script defer="" src="/stats.js"></script>')
    expect(html).not.toContain('made-up-key')
    expect(html).not.toContain('goatcounter')
    vi.unstubAllEnvs()
  })

  it('has the item Fans between Spelers and Forum', async () => {
    const html = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

    expect(html).toMatch(/Spelers<\/a>.*<a [^>]*href="\/fans"[^>]*>Fans<\/a>.*Forum/)
  })

  it('has the account button, the link Inloggen, in the header', async () => {
    const html = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )
    const header = /<header class="hf-page-header">.*?<\/header>/s.exec(html)?.[0] ?? ''

    expect(header).toContain('aria-label="Inloggen"')
    expect(header).toContain('href="/fans/inloggen"')
    expect(header).not.toContain('Mijn account')
  })

  it('draws the same header for everybody: nothing in the layout depends on who is logged in', async () => {
    const html = async () =>
      render(
        <RootLayout shortcuts={null} subnav={null}>
          Inhoud
        </RootLayout>,
      )

    expect(await html()).toBe(await html())
  })

  it('puts the two sentences of the footer in a paragraph each, and the line for paper, before the links', async () => {
    const html = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

    expect(html).toContain(
      '<footer class="hf-page-footer"><p class="hf-meta">Alles over onze club op één plek.</p><p class="hf-meta">Voor fans door fans, sinds 1997.</p><p class="hf-meta hf-print-only">sc Heerenveen Fansite</p><nav',
    )
  })

  it('links to Over ons, Contact, Bronnen, Privacy, Toegankelijkheid, Updates and Beheer in the footer, in a navigation named Over de site', async () => {
    const html = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )
    const footer = html.match(/<footer[^>]*>.*<\/footer>/s)?.[0] ?? ''

    expect(footer).toContain('<nav aria-label="Over de site"')
    expect(
      [...footer.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map(([, href, label]) => [href, label]),
    ).toEqual([
      ['/over-ons', 'Over ons'],
      ['/contact', 'Contact'],
      ['/bronnen', 'Bronnen'],
      ['/privacy', 'Privacy'],
      ['/toegankelijkheid', 'Toegankelijkheid'],
      ['/updates', 'Updates'],
      ['/beheer/inloggen', 'Beheer'],
    ])
  })
})

describe('the link to the top in the footer', () => {
  it('comes last in the footer, after the links, and goes to the top of the page', async () => {
    const html = await render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

    expect(html).toMatch(
      /<\/nav><a [^>]*aria-label="Naar boven"[^>]*class="hf-round-button hf-round-button-page hf-page-top-link"[^>]*href="#top"[^>]*>.*<\/a><\/footer>/s,
    )
  })
})

describe('the title of the layout', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  const metadataWith = async (nodeEnv: string) => {
    vi.stubEnv('NODE_ENV', nodeEnv)
    vi.stubEnv('REVIEW_BRANCH', 'feat/125-pnpm-review')
    vi.resetModules()

    return (await import('./layout')).metadata
  }

  it('shows the branch of pnpm review in the dev server, in the title and in a meta tag for the error page', async () => {
    expect(await metadataWith('development')).toMatchObject({
      other: { 'review-branch': 'feat/125-pnpm-review' },
      title: {
        default: 'feat/125-pnpm-review · sc Heerenveen Fansite',
        template: 'feat/125-pnpm-review · %s – sc Heerenveen Fansite',
      },
    })
  })

  it('never shows it in a build, whatever REVIEW_BRANCH holds', async () => {
    const metadata = await metadataWith('production')

    expect(metadata).toMatchObject({
      title: { default: 'sc Heerenveen Fansite', template: '%s – sc Heerenveen Fansite' },
    })
    expect(metadata).not.toHaveProperty('other')
  })
})

describe('the icons of the layout', () => {
  it('points to the icon as an SVG, to favicon.ico, and to the icon for the home screen of an iPhone, all on our own server', () => {
    expect(metadata.icons).toEqual({
      apple: { sizes: '180x180', type: 'image/png', url: '/apple-touch-icon.png' },
      icon: [
        { type: 'image/svg+xml', url: '/icon.svg' },
        { sizes: '16x16 32x32 48x48', type: 'image/x-icon', url: '/favicon.ico' },
      ],
    })
  })

  it('names the site Fansite under the icon on an iPhone', () => {
    expect(metadata.appleWebApp).toMatchObject({ title: 'Fansite' })
  })

  it('makes the status bar of the home screen app see-through, so the header runs under it', () => {
    expect(metadata.appleWebApp).toMatchObject({ statusBarStyle: 'black-translucent' })
  })

  it('lets the page use the whole screen, also behind a notch', async () => {
    expect((await generateViewport()).viewportFit).toBe('cover')
  })

  it('colours the bars of the browser with the header of the site, in light and in dark', async () => {
    expect((await generateViewport()).themeColor).toEqual([
      { color: headerColour.light, media: '(prefers-color-scheme: light)' },
      { color: headerColour.dark, media: '(prefers-color-scheme: dark)' },
    ])
    expect(headerColour.dark).not.toBe(headerColour.light)
  })
})

describe('the red header of the test environment', () => {
  afterEach(() => {
    pass.token = undefined
    pass.valid = true
    vi.unstubAllEnvs()
  })

  const page = () =>
    render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

  it('is red on acceptance for somebody with a valid pass, and so are the bars of the browser', async () => {
    vi.stubEnv('SITE_ENV', 'acceptance')
    pass.token = 'token'

    expect(await page()).toContain('class="hf-page hf-page-acceptance"')
    expect((await generateViewport()).themeColor).toEqual([
      { color: headerColour.acceptance, media: '(prefers-color-scheme: light)' },
      { color: headerColour.acceptance, media: '(prefers-color-scheme: dark)' },
    ])
  })

  it.each([
    ['without a pass', undefined, true],
    ['with a pass that is no longer valid', 'token', false],
  ])('is blue on acceptance %s', async (_name, token, valid) => {
    vi.stubEnv('SITE_ENV', 'acceptance')
    pass.token = token
    pass.valid = valid

    expect(await page()).not.toContain('hf-page-acceptance')
    expect(JSON.stringify(await generateViewport())).not.toContain(headerColour.acceptance)
  })

  it.each(['production', 'local'])('is blue on %s, also with a pass', async (environment) => {
    vi.stubEnv('SITE_ENV', environment)
    pass.token = 'token'

    expect(await page()).not.toContain('hf-page-acceptance')
    expect(JSON.stringify(await generateViewport())).not.toContain(headerColour.acceptance)
  })
})

describe('the black theme', () => {
  afterEach(() => {
    vi.mocked(usePathname).mockReturnValue('/wedstrijden')
    theme.black = false
    theme.message = ''
    pass.token = undefined
    requestHeaders.value = new Headers()
  })

  const page = () =>
    render(
      <RootLayout shortcuts={null} subnav={null}>
        Inhoud
      </RootLayout>,
    )

  const black = [
    { color: headerColour.black, media: '(prefers-color-scheme: light)' },
    { color: headerColour.black, media: '(prefers-color-scheme: dark)' },
  ]

  it('makes the page and the bars of the browser black for everybody', async () => {
    theme.black = true

    expect(await page()).toContain('class="hf-page hf-page-black"')
    expect((await generateViewport()).themeColor).toEqual(black)
  })

  it('shows the text of the owner under the menu, before the page', async () => {
    theme.black = true
    theme.message = 'Een <korte> tekst.'

    const html = await page()

    expect(html).toContain('aria-label="Mededeling"')
    expect(html).toContain('<p>Een &lt;korte&gt; tekst.</p>')
    expect(html.indexOf('</nav>')).toBeLessThan(html.indexOf('hf-page-announcement'))
    expect(html.indexOf('hf-page-announcement')).toBeLessThan(html.indexOf('hf-page-body'))
  })

  it.each(['/beheer', '/beheer/thema', '/beheer/inloggen'])('has no bar on %s, and is black there', async (path) => {
    vi.mocked(usePathname).mockReturnValue(path)
    theme.black = true
    theme.message = 'Een korte tekst.'

    const html = await page()

    expect(html).toContain('hf-page-black')
    expect(html).not.toContain('hf-page-announcement')
  })

  it('has no bar without a text, or with the theme off', async () => {
    theme.black = true

    expect(await page()).not.toContain('hf-page-announcement')

    theme.black = false
    theme.message = 'Een korte tekst.'

    expect(await page()).not.toContain('hf-page-announcement')
  })

  it('goes before the red header of acceptance', async () => {
    theme.black = true
    pass.token = 'geldig'
    vi.stubEnv('SITE_ENV', 'acceptance')

    const html = await page()

    expect(html).toContain('hf-page-black')
    expect(html).not.toContain('hf-page-acceptance')
    expect((await generateViewport()).themeColor).toEqual(black)
  })

  it('is on the page of the gate of acceptance too, with its bars', async () => {
    theme.black = true
    requestHeaders.value = new Headers({ 'x-fansite-gate': '1' })

    expect(await page()).toContain('class="hf-page hf-page-black"')
  })

  it('leaves the site as usual when it is off', async () => {
    expect(await page()).not.toContain('hf-page-black')
    expect(JSON.stringify(await generateViewport())).not.toContain(headerColour.black)
  })
})

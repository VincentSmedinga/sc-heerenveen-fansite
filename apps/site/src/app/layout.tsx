import '@fansite/design-system/index.css'

import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { Body, Head, Link, Logo, Navigation, Page, PullToRefresh, Root, Text } from '@fansite/design-system'
import { preloadedFonts } from '@fansite/design-system/fonts'
import { headers } from 'next/headers'
import { connection } from 'next/server'
import { preload } from 'react-dom'

import { pageAppearance } from '../appearance'
import { gateHeader } from '../beheer/access'
import { currentBlackTheme } from '../black-theme'
import { headerColour } from '../colours'
import { reviewBranch, statsSettings } from '../env'
import { HelpInvitation } from '../HelpInvitation'
import { PrintSource } from '../PrintSource'
import { PublicOnly } from '../PublicOnly'
import { ServiceWorker } from '../ServiceWorker'
import { SiteNavigation } from '../SiteNavigation'
import { SupporterButton } from '../SupporterButton'
import { ThemeToggle } from '../ThemeToggle'
import { withBranch } from '../title'
import { updatesPath, updatesTitle } from '../updates'

// The links in the footer, about the site itself: the page about us, the contact form, the
// sources, the privacy page, the accessibility statement, the updates and the admin. The main
// menu does not have them. Beheer is a plain link for everybody: the app on a Home Screen has
// no address bar and no mark in its storage (#938). The login page is public already.
const footerItems = [
  { href: '/over-ons', label: 'Over ons' },
  { href: '/contact', label: 'Contact' },
  { href: '/bronnen', label: 'Bronnen' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/toegankelijkheid', label: 'Toegankelijkheid' },
  { href: updatesPath, label: updatesTitle },
  { href: '/beheer/inloggen', label: 'Beheer' },
]

const branch = reviewBranch()

export const metadata: Metadata = {
  // The icon for the tab is the SVG, and browsers that don't read SVG or ask for /favicon.ico
  // themselves get the ICO. The PNGs for the home screen of an iPhone and for the manifest are
  // in app/manifest.ts. All are made by scripts/make-icons.js. The status bar of the app is
  // see-through, so the header runs under it (see the decision in
  // docs/beslissingen/redactie/).
  appleWebApp: { statusBarStyle: 'black-translucent', title: 'Fansite' },
  icons: {
    apple: { sizes: '180x180', type: 'image/png', url: '/apple-touch-icon.png' },
    icon: [
      { type: 'image/svg+xml', url: '/icon.svg' },
      { sizes: '16x16 32x32 48x48', type: 'image/x-icon', url: '/favicon.ico' },
    ],
  },
  // The error page and "Pagina niet gevonden" set their own title in the browser, and read the
  // branch from this tag (see app/error.tsx and NotFoundTitle.tsx).
  ...(branch === undefined ? {} : { other: { 'review-branch': branch } }),
  title: {
    default: withBranch('sc Heerenveen Fansite', branch),
    template: withBranch('%s – sc Heerenveen Fansite', branch),
  },
}

// The browser colours its own bars with the header of the site, which is a step lighter in
// dark. Safari on an iPhone doesn't use this for its status bar: it takes the colour of the
// strip at the top of the page (see .hf-page-top-edge in page.css). The page uses the whole
// screen, also behind a notch, and keeps its content clear of it with the insets in page.css
// (viewport-fit=cover). In the black theme the bars are black, and on acceptance the header of
// somebody who is signed in is red, and so are the bars.
export async function generateViewport(): Promise<Viewport> {
  const appearance = await pageAppearance()
  const other = appearance === 'default' ? undefined : headerColour[appearance]

  return {
    themeColor: [
      { color: other ?? headerColour.light, media: '(prefers-color-scheme: light)' },
      { color: other ?? headerColour.dark, media: '(prefers-color-scheme: dark)' },
    ],
    viewportFit: 'cover',
  }
}

// Every page has the same header and footer, and puts its content in a Page.Main in the
// Page.Body, so a page with a sidebar names its areas on the Page.Main. Without data-theme on
// Root, light and dark follow the system setting. A visitor who pressed the theme button in the
// header gets data-theme on it from public/theme.js, which runs before the first paint, so
// React must not mind the attribute it did not render (suppressHydrationWarning). The header
// has the logo and the theme button, and the main menu comes right after it, on the same blue;
// the order in the code is the order of the focus.
//
// A page can put a bar under the header, outside the Page.Body and so outside its main (see
// Page.Shortcuts). The page's children sit in the Page.Body, so the page can't render the bar
// there itself. The slot `@shortcuts` (a parallel route, see app/@shortcuts) lets a page add
// it: the route of the same path in the slot renders the bar, in the HTML, before the
// Page.Body, without JavaScript to move it. A page without a route in the slot gets an empty
// one. The pages under /beheer fill it with the bar of the admin (app/@shortcuts/beheer).
//
// The slot `@subnav` works the same way for the bar of sub-pages of Wedstrijden and Spelers,
// which is part of the main menu and so goes into it, not between the menu and the Page.Body.
// Its links keep the season and the choice of competition of the page, and the choice is only
// in the query string, which a page and a slot can read on the server and a layout cannot. Only
// the pages of Wedstrijden, Tegenstanders and Spelers have a route in the slot, and they
// already render on each request; every other page gets an empty slot, which is static (see
// SiteNavigation for why not `useSearchParams`).
export default async function RootLayout({
  children,
  shortcuts,
  subnav,
}: {
  children: ReactNode
  shortcuts: ReactNode
  subnav: ReactNode
}) {
  // Every page is made on request, also one that Next.js would build in advance, such as the
  // page "niet gevonden": the same build runs on acceptance and on production, and the settings
  // of each are read when the server runs.
  await connection()

  // The two fonts above the fold are asked for in the head, before the stylesheet has told the
  // browser it needs them, so they are in before the first paint (see preloadedFonts). A font
  // needs `crossOrigin`, also from our own domain, or the browser fetches it twice.
  for (const href of preloadedFonts) {
    preload(href, { as: 'font', crossOrigin: 'anonymous', type: 'font/woff2' })
  }

  // The page of the gate of acceptance (#302) has the logo alone: every link of the menus would
  // lead back to it. It counts no view, and installs no service worker.
  if ((await headers()).get(gateHeader) !== null) {
    return (
      <Root suppressHydrationWarning>
        <Head script="/theme.js" />
        <Body>
          <Page appearance={await pageAppearance()}>
            <Page.Header>
              <Logo />
            </Page.Header>
            <Page.Body>{children}</Page.Body>
          </Page>
        </Body>
      </Root>
    )
  }

  const message = (await currentBlackTheme())?.message ?? ''

  return (
    <Root suppressHydrationWarning>
      {/* stats.js counts the page view, only where GoatCounter is set up (#2371). */}
      <Head deferredScript={statsSettings() === undefined ? undefined : '/stats.js'} script="/theme.js" />
      <Body>
        <PullToRefresh />
        <ServiceWorker />
        <Page appearance={await pageAppearance()}>
          <Page.Header>
            <Link href="/">
              <Logo />
            </Link>
            <SupporterButton />
            <ThemeToggle />
          </Page.Header>
          <SiteNavigation subnav={subnav} />
          {shortcuts}
          {/* The owner's short text under all bars of the menu, in the black theme. It is for
              visitors, so the admin has no bar. */}
          {message === '' ? null : (
            <PublicOnly>
              <Page.Announcement label="Mededeling">{message}</Page.Announcement>
            </PublicOnly>
          )}
          <Page.Body>{children}</Page.Body>
          <HelpInvitation />
          <Page.Footer>
            <Text appearance="meta">Alles over onze club op één plek.</Text>
            <Text appearance="meta">Voor fans door fans, sinds 1997.</Text>
            <PrintSource />
            <Navigation items={footerItems} label="Over de site" />
            <Page.TopLink label="Naar boven" />
          </Page.Footer>
        </Page>
      </Body>
    </Root>
  )
}

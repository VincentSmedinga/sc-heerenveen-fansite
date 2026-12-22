// Tells our own server about a page view, which passes it on to GoatCounter (#2371, see
// src/stats.ts). It sends one message when a page is loaded, with the path without the query,
// the title, the page you came from without query or anchor, and the width of the screen. It
// asks nothing of another domain. A visitor with Do Not Track or Global Privacy Control on, the
// admin, the personal pages of Fans, the error page and the page "niet gevonden" send nothing.
// The page of an error that nothing caught is built in the browser, where a script that React
// adds doesn't run, so this file isn't even loaded there.
;(() => {
  // The same list as src/stats-paths.ts; src/stats-script.test.ts compares them.
  const uncounted = [
    '/beheer',
    '/fans/mijn-account',
    '/fans/herinnering',
    '/fans/inloggen',
    '/fans/aanmelden',
    '/fans/geblokkeerd',
  ]
  const isUncounted = (pathname) => uncounted.some((path) => pathname === path || pathname.startsWith(`${path}/`))

  /** The page before this one, or nothing: no query, no anchor, and no page we never count. */
  const referrer = () => {
    try {
      const url = new URL(document.referrer)
      const address = url.origin + url.pathname

      return !/^https?:$/.test(url.protocol) ||
        address.length > 500 ||
        (url.origin === location.origin && isUncounted(url.pathname))
        ? ''
        : address
    } catch {
      return ''
    }
  }

  const send = () => {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) {
      return
    }

    // The error page and "niet gevonden" carry a mark, and a failed request has a status of 400
    // or more where the browser tells us.
    const [entry] = performance.getEntriesByType('navigation')

    if (isUncounted(location.pathname) || document.querySelector('[data-uncounted]') || entry?.responseStatus >= 400) {
      return
    }

    navigator.sendBeacon?.(
      '/stats',
      JSON.stringify({
        path: location.pathname,
        referrer: referrer(),
        // The title of a search page holds what was typed, so it stays here.
        title: location.pathname.endsWith('/zoeken') ? '' : document.title.slice(0, 200),
        width: Math.round(screen.width),
      }),
    )
  }

  // A page that is only loaded in advance is counted when the visitor opens it.
  if (document.prerendering) {
    document.addEventListener('prerenderingchange', send, { once: true })
  } else {
    send()
  }
})()

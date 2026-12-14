'use client'

import { Text } from '@fansite/design-system'
import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

const siteName = 'sc Heerenveen Fansite'

/**
 * The parameters that hold a code for logging in or for a link in a mail, so the line on paper
 * leaves them out: the token of the links to log in, sign up and change an address, the code of
 * the link that turns a reminder off, and the reference of a login that waits for its code. A
 * new parameter of that kind goes here too.
 */
const secretParameters = ['token', 'code', 'ref']

/** The address as the address bar has it, without the parameters that hold a code. */
export function paperAddress(href: string) {
  const address = new URL(href)
  removeCodes(address)

  return address.href
}

/**
 * The line at the foot of a printed page that says where it comes from: the name of the site
 * and the address of the page. It is only on paper (`hf-print-only`). The address is read when
 * the browser starts to print, so it is the one of that moment, also after a visit to another
 * page or another choice inside the site. Without JavaScript the line has the name alone. The
 * date and the page numbers are for the browser.
 */
export function PrintSource() {
  const [address, setAddress] = useState<string>()

  useEffect(() => {
    // The browser takes its picture of the page when the listener is done, so the line is
    // rendered at once (`flushSync`).
    const write = () => flushSync(() => setAddress(paperAddress(window.location.href)))

    window.addEventListener('beforeprint', write)

    return () => window.removeEventListener('beforeprint', write)
  }, [])

  return (
    <Text appearance="meta" className="hf-print-only">
      {address === undefined ? siteName : `${siteName} – ${address}`}
    </Text>
  )
}

/**
 * Takes the codes out of the address, also out of a return address in a parameter, such as the
 * `?terug=` of logging in. It says whether it took one out. It only writes the query again when
 * it did, so an address without a code stays as the address bar has it.
 */
function removeCodes(address: URL) {
  let removed = false

  for (const [name, value] of [...address.searchParams]) {
    if (secretParameters.includes(name)) {
      address.searchParams.delete(name)
      removed = true
    } else if (value.startsWith('/')) {
      // Behind the origin, so a value such as `//[` is a path and not a host that fails.
      const back = new URL(`${address.origin}${value}`)

      if (removeCodes(back)) {
        address.searchParams.set(name, `${back.pathname}${back.search}${back.hash}`)
        removed = true
      }
    }
  }

  return removed
}

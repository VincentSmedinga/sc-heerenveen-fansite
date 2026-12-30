/* eslint-disable no-restricted-syntax -- `next/og` draws these elements on the server, and it
   draws no component of the design system. */
import type { ReactNode } from 'react'

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { siteName } from './pages'
import { fontFamily } from './share-card-font'

// The frame of every share image (#2902): sand with one white card, the shield and the name of
// the site above it. A card draws inside it. The elements are plain `div`s and `img`s with
// inline styles, because `next/og` draws them and knows no stylesheet. A `div` is a flex box.

export const shareCardSize = { height: 630, width: 1200 } as const

/** The room inside the white card, between its borders and its padding. */
export const shareCardTextWidth = 1200 - 2 * 40 - 2 * 1 - 2 * 52

/**
 * The colours of the light theme, by the name of their token in the design system.
 * share-card.test.ts fails when one differs from the token.
 */
export const shareColours = {
  'blue-900': '#04214e',
  'green-700': '#106d33',
  'grey-50': '#faf8f4',
  'grey-200': '#e3dfd7',
  'grey-550': '#77726a',
  'grey-600': '#635e54',
  'grey-700': '#4c473e',
  'grey-800': '#35312a',
  'red-700': '#a91518',
  white: '#ffffff',
} as const

/** The address of this site as the cards show it: the one of production, also on acceptance. */
export const shareCardSite = 'sc.heerenveen.org'

let shield: string | undefined

export function ShareCardFrame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        backgroundColor: shareColours['grey-50'],
        color: shareColours['blue-900'],
        display: 'flex',
        flexDirection: 'column',
        fontFamily,
        ...shareCardSize,
      }}
    >
      <div
        style={{
          alignItems: 'center',
          display: 'flex',
          height: 128,
          justifyContent: 'space-between',
          padding: '0 48px',
        }}
      >
        <div style={{ alignItems: 'center', display: 'flex', gap: 18 }}>
          <img alt="" height={80} src={shieldAddress()} width={80} />
          <div style={{ display: 'flex', fontSize: 32, fontWeight: 600 }}>{siteName}</div>
        </div>
        <div style={{ color: shareColours['grey-700'], display: 'flex', fontSize: 24 }}>{shareCardSite}</div>
      </div>
      <div
        style={{
          backgroundColor: shareColours.white,
          border: `1px solid ${shareColours['grey-200']}`,
          borderRadius: 20,
          display: 'flex',
          flexDirection: 'column',
          height: 462,
          margin: '0 40px',
          padding: '28px 52px 26px',
        }}
      >
        {children}
      </div>
    </div>
  )
}

/**
 * A short mark of what a card shows and how: it changes with any word, figure, colour or
 * measure in the elements. `card` holds no components, only elements, so their text is all
 * there is to them.
 */
export function shareCardVersion(card: ReactNode) {
  return createHash('sha256').update(JSON.stringify(card, withoutOwner)).digest('hex').slice(0, 16)
}

/** The shield of the site as a data address, so the drawing loads nothing. */
function shieldAddress() {
  shield ??= `data:image/svg+xml;base64,${readFileSync(path.join(process.cwd(), 'public/icon.svg')).toString('base64')}`

  return shield
}

// React keeps who made an element in fields that start with `_`, which differ per run.
function withoutOwner(key: string, value: unknown) {
  return key.startsWith('_') ? undefined : value
}

/* eslint-disable no-restricted-syntax -- `next/og` draws these elements on the server, and it
   draws no component of the design system. */
import type { PlayerPage } from './player-page'
import type { PlayerSeason } from './player-seasons'

import { playerKeyFigures } from './player-key-figures'
import { ShareCardFrame, shareCardSite, shareCardTextWidth, shareColours } from './share-card'
import { drawable, type FontWeight, textWidth } from './share-card-font'

// The share image of the page of a player (#2902): the line and the years, the name, and the
// key figures of the page. A figure we don't know is left out.

/** What the card of a player says, before anything is left out for the font. */
export type PlayerCard = {
  figures: { figure: string; label: string; limit: string | undefined }[]
  givenName: string | undefined
  /** The line, then the years, each only when we know it. */
  kicker: { line: string | undefined; years: string | undefined }
  surname: string
}

/** A name longer than this takes two lines. */
const oneLineCharacters = 18

/** The size of each of the two lines of a long name. */
const twoLineSize = 56

/** The text of the image for `og:image:alt`: everything the card says. */
export function playerCardAlt({ figures, givenName, kicker, surname }: PlayerCard) {
  const name = [givenName, surname].filter((part) => part !== undefined && part !== '').join(' ')
  const head = [name, kicker.line, kicker.years].filter((part) => part !== undefined).join(', ')
  const row = figures
    .map(({ figure, label, limit }) => `${figure} ${label}${limit === undefined ? '' : ` (${limit})`}`)
    .join('; ')

  return [`${head}.`, ...(row === '' ? [] : [`${row}.`]), shareCardSite].join(' ')
}

/**
 * The elements of the card. It is a function and not a component, so the mark of the card
 * (`shareCardVersion`) sees every word in it.
 */
export function playerCardElement(card: PlayerCard) {
  const line = card.kicker.line === undefined ? undefined : drawable(capital(card.kicker.line))
  const years = card.kicker.years === undefined ? undefined : drawable(card.kicker.years)
  const kicker = [line, years].filter((part) => part !== undefined)

  return ShareCardFrame({
    children: [
      <div key="kicker" style={{ display: 'flex', fontSize: 26, gap: 26, lineHeight: '36px' }}>
        {kicker.map((part, index) => (
          <div
            key={part}
            style={{
              color: index === 0 ? shareColours['blue-900'] : shareColours['grey-600'],
              display: 'flex',
              fontWeight: index === 0 ? 600 : 400,
            }}
          >
            {part}
          </div>
        ))}
      </div>,
      <div key="name" style={{ display: 'flex', flexDirection: 'column' }}>
        {Name({ givenName: drawable(card.givenName ?? ''), surname: drawable(card.surname) })}
      </div>,
      <div key="figures" style={{ display: 'flex', gap: 48, marginTop: 'auto' }}>
        {card.figures.map(({ figure, label, limit }) => (
          <div key={label} style={{ display: 'flex', flexDirection: 'column', maxWidth: 240 }}>
            <div style={{ display: 'flex', fontSize: 92, fontWeight: 600, lineHeight: 1 }}>{drawable(figure)}</div>
            <div
              style={{
                color: shareColours['grey-800'],
                display: 'flex',
                fontSize: 27,
                fontWeight: 500,
                marginTop: 6,
              }}
            >
              {drawable(label)}
            </div>
            <div style={{ color: shareColours['grey-600'], display: 'flex', fontSize: 22, minHeight: 30 }}>
              {drawable(limit ?? '')}
            </div>
          </div>
        ))}
      </div>,
    ],
  })
}

export function playerCardOf(
  page: Pick<PlayerPage, 'line' | 'nameParts' | 'seasons'>,
  seasons: readonly PlayerSeason[],
): PlayerCard {
  const { figures, shortLimits } = playerKeyFigures(seasons, page.line)
  const names = seasons.length === 0 ? page.seasons : seasons.map(({ season }) => season)

  return {
    figures: figures.map(({ figure, label }, index) => ({
      figure,
      // The page breaks a long word with a soft hyphen; the card has room for it.
      label: label.replaceAll('\u00ad', ''),
      limit: shortLimits[index],
    })),
    givenName: page.nameParts.givenName,
    kicker: { line: page.line, years: yearsOf(names) },
    surname: page.nameParts.surname,
  }
}

/** The largest size up to `size` at which a text fits the width of the card. */
function fitted(text: string, size: number, weight: FontWeight) {
  const width = textWidth(text, size, weight)

  return width <= shareCardTextWidth ? size : Math.floor((size * shareCardTextWidth) / width)
}

/** The name on one line, or on two when it is long, at a size that fits the card. */
function Name({ givenName, surname }: { givenName: string; surname: string }) {
  const first = { color: shareColours['grey-700'], fontWeight: 400 }
  const family = { color: shareColours['blue-900'], fontWeight: 700 }
  const name = [givenName, surname].filter((part) => part !== '').join(' ')
  const oneLine =
    name.length <= oneLineCharacters &&
    textWidth(givenName === '' ? '' : `${givenName} `, 84, 400) + textWidth(surname, 84, 700) <= shareCardTextWidth

  if (oneLine) {
    return (
      <div style={{ display: 'flex', fontSize: 84, gap: textWidth(' ', 84, 400), lineHeight: 1.1, marginTop: 40 }}>
        {givenName === '' ? null : <div style={{ display: 'flex', whiteSpace: 'nowrap', ...first }}>{givenName}</div>}
        <div style={{ display: 'flex', whiteSpace: 'nowrap', ...family }}>{surname}</div>
      </div>
    )
  }

  return (
    // Two lines end about where the one large line ends, so the figures have as much air.
    <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1, marginTop: 12 }}>
      {givenName === '' ? null : (
        <div style={{ display: 'flex', fontSize: fitted(givenName, twoLineSize, 400), whiteSpace: 'nowrap', ...first }}>
          {givenName}
        </div>
      )}
      <div style={{ display: 'flex', fontSize: fitted(surname, twoLineSize, 700), whiteSpace: 'nowrap', ...family }}>
        {surname}
      </div>
    </div>
  )
}

/** "1996–2009" from the first and last season, or "2004/05" for one season. */
function yearsOf(seasons: readonly string[]) {
  const sorted = [...seasons].sort()
  const first = sorted[0]
  const last = sorted.at(-1)

  if (first === undefined || last === undefined) {
    return undefined
  }

  return first === last ? first : `${first.slice(0, 4)}–${(Number(last.slice(0, 4)) + 1).toString()}`
}

const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

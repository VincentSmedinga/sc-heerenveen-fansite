import type { ReactNode } from 'react'

import { seasonOf } from '@fansite/db/season'
import { Card, CardLink, Heading, type KeyFigure, KeyFigures, Page, SeasonPicker, Text } from '@fansite/design-system'

import type { ScoredMatch } from './matches'

import { type CompetitionChoice, competitionFields, competitionQuery } from './competition'
import { CompetitionSwitch } from './CompetitionSwitch'
import { FailedPartNotice } from './FailedPartNotice'
import { pickerPathOf } from './season-page'
import {
  allSeasonsAddress,
  allSeasonsSlug,
  seasonAddress,
  seasonChoices,
  seasonChoicesWithAll,
  seasonSlug,
} from './seasons'

/**
 * The theme pages of Wedstrijden and of Spelers: one subject each, such as Resultaten or the
 * Doelpunten of the players, for one season or for all seasons. This file is what they share:
 * the layout (`ThemePage`), the choices beside the heading (`ThemeChoices`) and the sentences
 * for a page with nothing to show. The data the pages of Wedstrijden share is in theme-data.ts.
 */

/** A column of cards, with the name its section has for a screen reader. */
export type ThemeColumn = { cards: ReactNode; label: string }

type ThemePageProps = (
  | {
      /**
       * How a wide screen divides its width: `side` is a wide column and a narrow one beside
       * it, `equal` two columns as wide as each other.
       */
      columns?: 'equal' | 'side'
      /** The credit of the sources, across the page, under the cards. */
      credit?: ReactNode
      /** The key figures of the page. None means no row, unless there is a `line`. */
      figures?: readonly KeyFigure[]
      /** What stands across the page under the columns, above the credit. */
      foot?: ReactNode
      /** A card across the page, above the columns. */
      full?: ReactNode
      /** A line of text under the key figures, such as `sinceLine` of ThemeLinks.tsx. */
      line?: ReactNode
      /** The first column, the wide one with `side`. */
      main: ThemeColumn
      /** A sentence above the cards, such as that of a season without line-ups. */
      notice?: ReactNode
      /** The second column. Without a card for it, the page has none. */
      side?: ThemeColumn | undefined
    }
  | {
      columns?: never
      credit?: ReactNode
      figures?: never
      foot?: never
      full?: never
      line?: never
      main?: never
      /** What stands in place of the figures and the cards, such as `NoMatchesYet`. */
      notice: ReactNode
      side?: never
    }
) & {
  /** The choices beside the heading, under it on a phone. A page without a choice has none. */
  choices?: ReactNode
  /** The name of the theme: the heading of the page and its only heading of level 1. */
  theme: string
}

/**
 * The notice of a theme page of a season without a played match. The current season has not
 * begun yet, and links to the season before it. A season that is over has no results in our
 * data. Both link to all seasons, unless the page has none (`allSeasons`). The links keep the
 * choice of competition.
 */
export function NoMatchesYet({
  allSeasons = true,
  competition,
  path,
  season,
  seasons,
  theme,
}: {
  allSeasons?: boolean
  competition: CompetitionChoice
  path: string
  season: string
  seasons: readonly string[]
  theme: string
}) {
  const now = seasonOf(new Date())
  const current = season === now
  const query = competitionQuery(competition)
  const earlier = current ? seasons.find((other) => other < season) : undefined
  const links = [
    ...(earlier === undefined
      ? []
      : [{ href: `${seasonAddress(path, earlier, now)}${query}`, label: `${theme} van ${earlier}` }]),
    // Without a season before the current one, all seasons have nothing either.
    ...(!allSeasons || (current && earlier === undefined)
      ? []
      : [{ href: `${allSeasonsAddress(path)}${query}`, label: `${theme} van alle seizoenen` }]),
  ]

  return (
    <ThemeNotice links={links}>
      {current ? `Van ${season} is nog geen wedstrijd gespeeld.` : `Van ${season} hebben we geen uitslagen.`}
    </ThemeNotice>
  )
}

/**
 * The choices of a theme page that offers a season and a competition: the season picker, with
 * "Alle seizoenen" first unless the theme has no page for it (`allSeasons`), and the switch
 * between the competitions that have a played match in `matches`. Both work without
 * JavaScript: the picker is a form that asks `<path>/kies`, and each choice of the switch is a
 * link. Without `season` the page counts all seasons.
 */
export function ThemeChoices({
  allSeasons = true,
  competition,
  matches,
  path,
  season,
  seasons,
}: {
  /** Whether the season picker offers "Alle seizoenen", for a theme that has a page for it. */
  allSeasons?: boolean
  competition: CompetitionChoice
  /** The matches of the season of the page, or of all seasons. */
  matches: readonly Omit<ScoredMatch, 'goals'>[]
  /** The base address of the theme, which is the address of its current season. */
  path: string
  season?: string | undefined
  /** The seasons to choose from, the newest first. */
  seasons: readonly string[]
}) {
  const address = season === undefined ? allSeasonsAddress(path) : seasonAddress(path, season, seasonOf(new Date()))

  return (
    <>
      <SeasonPicker
        action={pickerPathOf(path)}
        fields={competitionFields(competition)}
        options={allSeasons ? seasonChoicesWithAll(seasons) : seasonChoices(seasons)}
        size="small"
        value={season === undefined ? allSeasonsSlug : seasonSlug(season)}
      />
      <CompetitionSwitch address={address} competition={competition} matches={matches} />
    </>
  )
}

/** The sentence of a theme page that has nothing to show, with the ways on under it. */
export function ThemeNotice({
  children,
  links = [],
}: {
  children: string
  /** Where to go instead. Each link says where it goes. */
  links?: readonly { href: string; label: string }[]
}) {
  return (
    <Card as="div">
      <Text>{children}</Text>
      {links.map(({ href, label }) => (
        <CardLink href={href} key={href}>
          {label}
        </CardLink>
      ))}
    </Card>
  )
}

/**
 * The layout of a theme page. The source order is the order on a phone, in one column, and
 * the order of the keyboard: the heading, the choices, the key figures with the line under
 * them, the card across the page, the first column, the second column, the foot and the
 * credit. On a wide screen the choices stand beside the heading and the two columns beside
 * each other. Each card is a heading of level 2.
 */
export function ThemePage({ choices, theme, ...content }: ThemePageProps) {
  const figures = content.figures ?? []
  // The key figures and the line under them share a cell, so the line stays close to them.
  const hasFigures = figures.length > 0 || content.line !== undefined
  const rows = [
    ...(content.notice === undefined ? [] : ['notice']),
    ...(hasFigures ? ['figures'] : []),
    ...(content.full === undefined ? [] : ['full']),
  ]
  const columns = content.main === undefined ? [] : ['main', ...(content.side === undefined ? [] : ['side'])]
  const credit = [...(content.foot === undefined ? [] : ['foot']), ...(content.credit === undefined ? [] : ['credit'])]
  const toolbar = choices === undefined ? [] : ['toolbar']
  const areas = {
    narrow: ['head', ...toolbar, ...rows, ...columns, ...credit],
    wide: [
      choices === undefined ? 'head head' : 'head toolbar',
      ...rows.map((row) => `${row} ${row}`),
      // A page without a second column leaves its place empty.
      ...(columns.length === 0 ? [] : [columns.length === 1 ? 'main .' : columns.join(' ')]),
      ...credit.map((row) => `${row} ${row}`),
    ],
  }

  return (
    <Page.Main areas={areas} columns={content.columns ?? 'side'}>
      <Page.Cell area="head">
        <Heading level={1}>{theme}</Heading>
        <FailedPartNotice />
      </Page.Cell>
      {choices === undefined ? null : <Page.Toolbar>{choices}</Page.Toolbar>}
      {content.notice === undefined ? null : <Page.Cell area="notice">{content.notice}</Page.Cell>}
      {hasFigures ? (
        <Page.Cell area="figures">
          {figures.length === 0 ? null : <KeyFigures across aria-label="Kerngetallen" figures={figures} />}
          {content.line}
        </Page.Cell>
      ) : null}
      {content.full === undefined ? null : <Page.Cell area="full">{content.full}</Page.Cell>}
      {content.main === undefined ? null : (
        <Page.Section area="main" aria-label={content.main.label}>
          {content.main.cards}
        </Page.Section>
      )}
      {content.side === undefined ? null : (
        <Page.Section area="side" aria-label={content.side.label}>
          {content.side.cards}
        </Page.Section>
      )}
      {content.foot === undefined ? null : <Page.Cell area="foot">{content.foot}</Page.Cell>}
      {content.credit === undefined ? null : <Page.Cell area="credit">{content.credit}</Page.Cell>}
    </Page.Main>
  )
}

import type { PageMainProps } from '@fansite/design-system'
import type { Metadata } from 'next'

import { listMatchSeasons } from '@fansite/db/queries'
import { seasonOf } from '@fansite/db/season'
import { Card, DataTable, Heading, Link, Notice, Page, SeasonPicker, Tag, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'
import { Fragment } from 'react'

import type { AdminMatchRow } from '#src/beheer/match-entries'
import type { MatchLack } from '#src/beheer/match-lacks'

import { compact } from '#src/beheer/density'
import { listAdminMatches } from '#src/beheer/match-entries'
import { clubsOf, whenOf } from '#src/beheer/match-line'
import { matchQualityPath } from '#src/beheer/quality'
import { requireRole } from '#src/beheer/require-role'
import { readUpNext } from '#src/beheer/up-next'
import { getDatabase } from '#src/database'
import { describeShowDelay, hasBegun } from '#src/matches'
import { seasonChoices, seasonFromSlug, seasonSlug } from '#src/seasons'

import { addPath, livePath, matchesPath, matchPath, recordPath, todoAnchor } from './paths'
import { UpNextCard } from './UpNextCard'

// Render on each request: who is logged in and which matches have an entry are not known when
// the site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Wedstrijden' }

type SearchParams = Record<string, string | string[] | undefined>

const done: Record<string, string> = {
  verwijderd: 'De wedstrijd is weggehaald, omdat hij niet meer op de pagina van Wikipedia staat.',
  'wedstrijd-weg': 'De wedstrijd is verwijderd, met zijn doelpunten en zijn gegevens.',
}

const notices: Record<string, string> = {
  besloten:
    'Over deze afwijking of wijziging is al beslist, door iemand anders, door het commando of door de import. Er is niets veranderd.',
  weg: 'Deze wedstrijd bestaat niet. Er is niets veranderd. Kies hieronder een wedstrijd.',
}

// The matches of a season for an editor, to fill in or to correct, in three groups, each in a
// card of its own: Te doen, what a match still lacks (`lacksOf`), only when something does;
// Gespeeld, the latest first; and Nog te spelen, the first first. A match in Te doen is in its
// own group too. What a match lacks is told in words, never in colour alone. An old address
// with `?tonen=` shows the list: the filters it chose are gone (issue 1991). The sidebar has
// the cards with the links to add a match and to the quality, and in the current season, above
// them, the card Aan de beurt, which says what is up now, with one step (issues 1992 and
// 2843).
export default async function MatchesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole('owner', 'editor')

  const { fout, gedaan, seizoen } = await searchParams
  const now = new Date()
  const current = seasonOf(now)
  const { db } = getDatabase()
  // The seasons up to the current one, which is always there. It is not the cached list of the
  // public pages: an editor must see a match that was added a minute ago.
  const seasons = [current, ...(await listMatchSeasons(db)).filter((known) => known < current)].sort().reverse()
  const requested = typeof seizoen === 'string' ? seasonFromSlug(seizoen) : undefined
  const season = requested !== undefined && seasons.includes(requested) ? requested : current
  const { rows } = await listAdminMatches(db, season, now)
  const upNext = season === current ? await readUpNext(db, rows, now) : undefined
  const latestFirst = [...rows].reverse()
  const groups: { id: string; matches: AdminMatchRow[]; title: string }[] = [
    {
      id: todoAnchor,
      matches: latestFirst.filter((match) => match.lacks.length > 0),
      title: 'Te doen',
    },
    { id: 'gespeeld', matches: latestFirst.filter((match) => hasBegun(match, now)), title: 'Gespeeld' },
    { id: 'nog-te-spelen', matches: rows.filter((match) => !hasBegun(match, now)), title: 'Nog te spelen' },
  ]
  const notice = typeof fout === 'string' ? notices[fout] : typeof gedaan === 'string' ? done[gedaan] : undefined

  const areas = areasOf(notice !== undefined)

  return (
    <Page.Main areas={areas} className={compact} columns="narrow-side">
      <Page.Cell area="head">
        <Page.Title>
          <Heading level={1}>Wedstrijden</Heading>
          <SeasonPicker action={matchesPath} options={seasonChoices(seasons)} value={seasonSlug(season)} />
        </Page.Title>
        <Text appearance="intro">
          Vul een wedstrijd in of verbeter hem, als Wikipedia achterloopt of een fout heeft. Wat je opslaat, staat{' '}
          {describeShowDelay(season, now)} op de site.
        </Text>
      </Page.Cell>
      {notice === undefined ? null : (
        <Page.Cell area="notice">
          <Notice>{notice}</Notice>
        </Page.Cell>
      )}
      {/* The sidebar comes before the lists in reading order, as on a phone (issue 2843). */}
      <Page.Section area="side" aria-label="Naast de wedstrijden">
        {upNext === undefined ? null : <UpNextCard upNext={upNext} />}
        <Card aria-labelledby="nieuwe-wedstrijd-kop" surface="soft">
          <Heading id="nieuwe-wedstrijd-kop" level={2}>
            Nieuwe wedstrijd
          </Heading>
          <Text>Een wedstrijd die Wikipedia niet heeft, zoals een oefenduel.</Text>
          <Card.Strip tone="blue">
            <Link href={addPath} icon="arrow-right">
              Wedstrijd toevoegen
            </Link>
          </Card.Strip>
        </Card>
        <Card aria-labelledby="kwaliteit-kop" surface="soft">
          <Heading id="kwaliteit-kop" level={2}>
            Kwaliteit
          </Heading>
          <Text>Wat er per seizoen ontbreekt.</Text>
          <Card.Strip tone="blue">
            <Link href={matchQualityPath} icon="arrow-right">
              Kwaliteit van wedstrijden
            </Link>
          </Card.Strip>
        </Card>
      </Page.Section>
      {rows.length === 0 ? (
        <Page.Cell area="main">
          <Text>Er zijn nog geen wedstrijden in het seizoen {season}.</Text>
        </Page.Cell>
      ) : (
        <Page.Section area="main" aria-label={`Wedstrijden in het seizoen ${season}`}>
          {groups
            .filter((group) => group.matches.length > 0)
            .map((group) => (
              <Card aria-labelledby={group.id} key={group.id}>
                <Heading id={group.id} level={2}>
                  {group.title} ({group.matches.length})
                </Heading>
                <DataTable
                  appearance="text"
                  caption={`${group.title} in het seizoen ${season}`}
                  columns={[{ date: true, name: 'Wedstrijd' }, 'Uitslag', 'Gegevens']}
                  rows={tableRows(group.matches)}
                />
              </Card>
            ))}
        </Page.Section>
      )}
    </Page.Main>
  )
}

/**
 * The areas of the page (issue 2843): the lists take the wide column and the cards with what
 * to do next the sidebar. On a phone the sidebar comes first. A row without a cell is left out,
 * or the grid would keep its space.
 */
function areasOf(notice: boolean): NonNullable<PageMainProps['areas']> {
  return {
    narrow: ['head', ...(notice ? ['notice'] : []), 'side', 'main'],
    wide: ['head head', ...(notice ? ['notice notice'] : []), 'main side'],
  }
}

/**
 * The rows of the table. The clubs are the row header and the only link, so a second meeting
 * gets its round. The line under it has the day, the kick-off and the competition.
 */
function tableRows(matches: readonly AdminMatchRow[]) {
  const names = matches.map(clubsOf)

  return matches.map((match, index) => {
    const clubs = names[index] as string

    return {
      cells: [
        { content: <ResultCell key="uitslag" match={match} />, sortValue: resultWordOf(match) },
        { content: <RecordCell key="gegevens" match={match} />, sortValue: recordWordOf(match) },
      ],
      header: names.indexOf(clubs) === names.lastIndexOf(clubs) ? clubs : `${clubs} (${match.round})`,
      href: targetOf(match),
      secondary: `${whenOf(match)} · ${match.competition}, ${match.round}`,
      // The matches sort by the day and the kick-off, not by the names of the clubs.
      sortHeader: `${match.matchDate} ${match.kickoffAt?.toISOString() ?? ''}`,
    }
  })
}

/** What the record column sorts on: the word of the state of the record. */
const recordWordOf = (match: AdminMatchRow) =>
  !match.recordable
    ? null
    : match.live
      ? 'Live'
      : match.recordToCheck
        ? 'Klopt niet'
        : match.recordStatus === 'klaar'
          ? 'Klaar'
          : match.recordStatus === 'bezig'
            ? 'Niet af'
            : 'Geen'

/** What the result column sorts on: the score, or the status when there is none. */
const resultWordOf = (match: AdminMatchRow) =>
  match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null
    ? homeFirst(match.home, match.goalsFor, match.goalsAgainst).join(' - ')
    : null

/**
 * The state of the record in one word: `Geen`, `Niet af`, `Klaar`, or `Live` while the match is
 * being played. A record that was done and does not fit the match any more is `Klopt niet`.
 */
function RecordCell({ match }: { match: AdminMatchRow }) {
  if (!match.recordable) {
    return (
      <>
        <Text aria-hidden="true" as="span">
          –
        </Text>
        <Text as="span" className="hf-visually-hidden">
          Geen gegevens: de wedstrijd is niet gespeeld
        </Text>
      </>
    )
  }

  if (match.live) {
    return 'Live'
  }

  if (match.recordToCheck) {
    return <Tag tone="attention">Klopt niet</Tag>
  }

  if (match.recordStatus === 'klaar') {
    return 'Klaar'
  }

  const word = match.recordStatus === 'bezig' ? 'Niet af' : 'Geen'

  // In the current season a record that is missing or not done is work to do; in an older one
  // it is a plain word, because most old matches have none.
  return match.lacks.includes('gegevens') ? <Tag tone="todo">{word}</Tag> : word
}

/** Where the link of a match goes: what the editor wants to do with it in its state. */
function targetOf(match: Pick<AdminMatchRow, 'id' | 'live' | 'recordable'>) {
  if (match.live) {
    return livePath(match.id)
  }

  return match.recordable ? recordPath(match.id) : matchPath(match.id)
}

/** The tags of the result column, for what a match lacks; the record has its own column. */
const lackTags: Partial<Record<MatchLack, string>> = {
  ruststand: 'Ruststand ontbreekt',
  toeschouwers: 'Toeschouwers ontbreken',
  uitslag: 'Uitslag ontbreekt',
  'verschil-wacht': 'Verschil wacht',
  'wikipedia-wacht': 'Wikipedia wacht',
  'wikipedia-wijkt-af': 'Wikipedia wijkt af',
}

/**
 * The score in the order of the match, or the status in a word when there is none yet. Only
 * what asks for action is a Tag: what the match lacks (`lacksOf`), in words.
 */
function ResultCell({ match }: { match: AdminMatchRow }) {
  const played = match.status === 'played'
  const score =
    played && match.goalsFor !== null && match.goalsAgainst !== null
      ? homeFirst(match.home, match.goalsFor, match.goalsAgainst).join(' - ')
      : undefined
  const status = {
    cancelled: 'Geannuleerd',
    played: '–',
    postponed: 'Uitgesteld',
    result_unknown: 'Uitslag onbekend',
    scheduled: 'Gepland',
  }[match.status]

  return (
    <>
      {score ?? (
        <Text aria-hidden={played ? 'true' : undefined} as="span">
          {status}
        </Text>
      )}
      {score === undefined && played ? (
        <Text as="span" className="hf-visually-hidden">
          Geen uitslag
        </Text>
      ) : null}
      {match.lacks.map((lack) => {
        const tag = lackTags[lack]

        return tag === undefined ? null : (
          <Fragment key={lack}>
            {' '}
            <Tag tone="attention">{tag}</Tag>
          </Fragment>
        )
      })}
    </>
  )
}

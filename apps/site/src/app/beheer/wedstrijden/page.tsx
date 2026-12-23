import type { PageMainProps } from '@fansite/design-system'
import type { Metadata } from 'next'

import { listMatchSeasons } from '@fansite/db/queries'
import { seasonOf } from '@fansite/db/season'
import { Card, DataTable, Heading, Link, Notice, Page, SeasonPicker, Tag, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'
import { Fragment } from 'react'

import type { AdminMatchRow } from '#src/beheer/match-entries'
import type { MatchLack } from '#src/beheer/match-lacks'

import { rowStyle } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { listAdminMatches } from '#src/beheer/match-entries'
import { clubsOf, whenOf } from '#src/beheer/match-line'
import { matchQualityPath } from '#src/beheer/quality'
import { requireRole } from '#src/beheer/require-role'
import { readUpNext } from '#src/beheer/up-next'
import { getDatabase } from '#src/database'
import { describeShowDelay, hasBegun } from '#src/matches'
import { seasonChoices, seasonFromSlug, seasonSlug } from '#src/seasons'

import { addPath, livePath, matchesPath, matchPath, reportPath, todoAnchor } from './paths'
import { UpNextCard } from './UpNextCard'

// Render on each request: who is logged in and which matches have an entry are not known when
// the site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Wedstrijden' }

type SearchParams = Record<string, string | string[] | undefined>

const done: Record<string, string> = {
  verwijderd: 'De wedstrijd is weggehaald, omdat hij niet meer op de pagina van Wikipedia staat.',
  'wedstrijd-weg': 'De wedstrijd is verwijderd, met zijn doelpunten en zijn verslag.',
}

const notices: Record<string, string> = {
  besloten:
    'Over deze afwijking of wijziging is al beslist, door iemand anders, door het commando of door de import. Er is niets veranderd.',
  weg: 'Deze wedstrijd bestaat niet. Er is niets veranderd. Kies hieronder een wedstrijd.',
}

// The matches of a season for an editor, to fill in or to correct, in three groups: Te doen,
// what a match still lacks (`lacksOf`), only when something does; Gespeeld, the latest first;
// and Nog te spelen, the first first. A match in Te doen is in its own group too. What a match
// lacks is told in words, never in colour alone. An old address with `?tonen=` shows the list:
// the filters it chose are gone (issue 1991). Above the list stand the cards with the links to
// add a match and to the quality; in the current season the card Aan de beurt, which says what
// is up now, with one step (issue 1992), stands before them.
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

  const areas = areasOf({ notice: notice !== undefined, upNext: upNext !== undefined })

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
      {upNext === undefined ? null : (
        // A grid stretches the card over the height of the cards beside it.
        <Page.Cell area="next" style={{ display: 'grid' }}>
          <UpNextCard upNext={upNext} />
        </Page.Cell>
      )}
      <Page.Section
        area="more"
        aria-label="Toevoegen en kwaliteit"
        // Beside Aan de beurt the two cards share its height; without it they are side by side.
        style={{ alignContent: 'stretch', alignSelf: 'stretch', ...(upNext === undefined ? rowStyle : {}) }}
      >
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
      <Page.Cell area="main">
        {rows.length === 0 ? (
          <Text>Er zijn nog geen wedstrijden in het seizoen {season}.</Text>
        ) : (
          <Card aria-labelledby="wedstrijden-kop">
            <Heading className="hf-visually-hidden" id="wedstrijden-kop" level={2}>
              Wedstrijden in het seizoen {season}
            </Heading>
            {groups
              .filter((group) => group.matches.length > 0)
              .map((group) => (
                <Fragment key={group.id}>
                  <Heading id={group.id} level={2}>
                    {group.title} ({group.matches.length})
                  </Heading>
                  <DataTable
                    appearance="text"
                    caption={`${group.title} in het seizoen ${season}`}
                    columns={[{ date: true, name: 'Wedstrijd' }, 'Uitslag', 'Verslag']}
                    rows={tableRows(group.matches)}
                  />
                </Fragment>
              ))}
          </Card>
        )}
      </Page.Cell>
    </Page.Main>
  )
}

/**
 * The areas of the page (issue 2424): the cards say what to do next, so they stand above the
 * list, which keeps the whole width. With Aan de beurt it takes the wide column, and the two
 * other cards stand beside it; without it they stand side by side. A row without a cell is left
 * out, or the grid would keep its space.
 */
function areasOf({ notice, upNext }: { notice: boolean; upNext: boolean }): NonNullable<PageMainProps['areas']> {
  const noticeRow = notice ? ['notice'] : []

  return {
    narrow: ['head', ...noticeRow, ...(upNext ? ['next'] : []), 'more', 'main'],
    wide: ['head head', ...noticeRow.map(() => 'notice notice'), upNext ? 'next more' : 'more more', 'main main'],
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
        { content: <ReportCell key="verslag" match={match} />, sortValue: reportWordOf(match) },
      ],
      header: names.indexOf(clubs) === names.lastIndexOf(clubs) ? clubs : `${clubs} (${match.round})`,
      href: targetOf(match),
      secondary: `${whenOf(match)} · ${match.competition}, ${match.round}`,
      // The matches sort by the day and the kick-off, not by the names of the clubs.
      sortHeader: `${match.matchDate} ${match.kickoffAt?.toISOString() ?? ''}`,
    }
  })
}

/** What the report column sorts on: the word of the state of the report. */
const reportWordOf = (match: AdminMatchRow) =>
  !match.reportable
    ? null
    : match.live
      ? 'Live'
      : match.reportToCheck
        ? 'Klopt niet'
        : match.reportStatus === 'klaar'
          ? 'Klaar'
          : match.reportStatus === 'bezig'
            ? 'Niet af'
            : 'Geen'

/** What the result column sorts on: the score, or the status when there is none. */
const resultWordOf = (match: AdminMatchRow) =>
  match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null
    ? homeFirst(match.home, match.goalsFor, match.goalsAgainst).join(' - ')
    : null

/**
 * The state of the report in one word: `Geen`, `Niet af`, `Klaar`, or `Live` while the match is
 * being played. A report that was done and does not fit the match any more is `Klopt niet`.
 */
function ReportCell({ match }: { match: AdminMatchRow }) {
  if (!match.reportable) {
    return (
      <>
        <Text aria-hidden="true" as="span">
          –
        </Text>
        <Text as="span" className="hf-visually-hidden">
          Geen verslag: de wedstrijd is niet gespeeld
        </Text>
      </>
    )
  }

  if (match.live) {
    return 'Live'
  }

  if (match.reportToCheck) {
    return <Tag tone="attention">Klopt niet</Tag>
  }

  if (match.reportStatus === 'klaar') {
    return 'Klaar'
  }

  const word = match.reportStatus === 'bezig' ? 'Niet af' : 'Geen'

  // In the current season a report that is missing or not done is work to do; in an older one
  // it is a plain word, because most old matches have none.
  return match.lacks.includes('verslag') ? <Tag tone="todo">{word}</Tag> : word
}

/** Where the link of a match goes: what the editor wants to do with it in its state. */
function targetOf(match: Pick<AdminMatchRow, 'id' | 'live' | 'reportable'>) {
  if (match.live) {
    return livePath(match.id)
  }

  return match.reportable ? reportPath(match.id) : matchPath(match.id)
}

/** The tags of the result column, for what a match lacks; the report has its own column. */
const lackTags: Partial<Record<MatchLack, string>> = {
  ruststand: 'Ruststand ontbreekt',
  toeschouwers: 'Toeschouwers ontbreken',
  uitslag: 'Uitslag ontbreekt',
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

import type { Metadata } from 'next'

import { CardLink, Heading, MatchIcon, Page, tableColumns, Tag, Text, YearCards } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { Fragment } from 'react'

import { getDatabase } from '#src/database'
import { fansPath } from '#src/fans-paths'
import { BackLink } from '#src/fans/BackLink'
import {
  archiveYearsCredit,
  averageText,
  capital,
  fantestPath,
  monthName,
  monthPath,
  monthSlug,
  monthTitle,
  quizMinimum,
} from '#src/fans/fantest'
import { currentMonth, findEntry, loadMonthQuiz, type MonthQuiz } from '#src/fans/fantest-entry'
import { type ArchiveMonth, averageOf, closedFigures, loadArchive, type MonthFigures } from '#src/fans/fantest-months'
import { quizFigures } from '#src/fans/game-figures'
import { GameStatisticsCard, LastRoundCard, RulesCard } from '#src/fans/GameCards'
import { gameAreas, GameHead, GameSide } from '#src/fans/GameLayout'
import { currentSupporter } from '#src/fans/require-supporter'
import { mayTakePart } from '#src/fans/take-part'
import { FocusOnLoad } from '#src/FocusOnLoad'
import { pageMetadata } from '#src/metadata'

import { PageLogIn } from '../inloggen/PageLogIn'
import { BlockedCard, Message, messages, ScoreCard } from './MonthQuizCards'
import { MonthQuizForm } from './MonthQuizForm'
import { Paragraphs } from './Paragraphs'
import { participantsText } from './QuizResult'

// The quiz of the month and the archive stand in the wide column, the cards beside the game in
// the narrow one (`GameSide`).
const areas = gameAreas(['month', 'archive'])

const messageId = 'fantest-melding'

// Render on each request: the quiz and the months come from the database, and who is logged in
// decides what the page shows.
export const dynamic = 'force-dynamic'

export const generateMetadata = async (): Promise<Metadata> => {
  const metadata = pageMetadata(fantestPath, 'Fankwis')

  // A visitor, such as a search engine, gets the page that is the same for everyone. What a
  // supporter sees is personal.
  return (await currentSupporter()) === undefined ? metadata : { ...metadata, robots: { follow: false, index: false } }
}

/**
 * The page of the Fankwis. First the quiz of the editors for the running month (issue 1482): a
 * supporter who is logged in and may take part answers it once and then sees the score, a
 * visitor sees the introduction and the way in, and a blocked account an explanation. No right
 * answer is read for this page. Then the figures of the last quiz of the editors that is over
 * (issue 1484), with a link to its right answers. Under that the months that are over: one card
 * for each year, the newest first, side by side (`YearCards`), with a row for each month that
 * has a quiz of the old fansite (issue 1480) or of the editors: a link and the average.
 */
export default async function FantestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const now = new Date()
  const { db } = getDatabase()
  const [quiz, supporter, parameters, archive, figures] = await Promise.all([
    loadMonthQuiz(db, now),
    currentSupporter(now),
    searchParams,
    loadArchive(db, now),
    closedFigures(),
  ])
  const latest = archive.find((item) => item.source === 'redactie')
  const { month, year } = currentMonth(now)
  const when = monthTitle(year, month)
  // Only a supporter who may take part and did has an entry.
  const entry =
    quiz !== undefined && supporter !== undefined && mayTakePart(supporter)
      ? await findEntry(db, supporter.id, quiz.id)
      : undefined
  // The score of the supporter on the last quiz of the editors that is over ("Vorige ronde").
  const latestEntry =
    latest !== undefined && supporter !== undefined && mayTakePart(supporter)
      ? await findEntry(db, supporter.id, latest.id)
      : undefined
  const archiveFigures = supporter === undefined ? await quizFigures() : undefined
  // A notice is about this supporter, so a visitor with the same address sees none. That the
  // answers are stored is only said when they are.
  const message = (Object.keys(messages) as (keyof typeof messages)[]).find(
    (name) =>
      parameters[name] === '1' &&
      supporter !== undefined &&
      (entry !== undefined || (name !== 'al' && name !== 'verstuurd')),
  )

  return (
    <Page.Main areas={areas}>
      <BackLink href={fansPath}>Fans</BackLink>
      <GameHead intro="Elke maand tien vragen over sc Heerenveen." title="Fankwis" />
      <Page.Cell area="month">
        <Heading id="fantest-maand" level={2}>
          {capital(when)}
        </Heading>
        {/* The key gives each notice the focus, also when one follows another. */}
        {message === undefined ? null : (
          <Fragment key={message}>
            <Message id={messageId}>{messages[message]}</Message>
            <FocusOnLoad id={messageId} />
          </Fragment>
        )}
        {quiz === undefined ? (
          <Text>Voor {when} staat er geen Fankwis klaar.</Text>
        ) : (
          <>
            <Paragraphs text={quiz.intro} />
            {cardOf(quiz, supporter, entry, monthSlug(year, month))}
          </>
        )}
      </Page.Cell>
      <Page.Cell area="archive">
        <Heading level={2}>Fankwis van toen</Heading>
        <Text appearance="meta">
          {archiveYearsCredit} Het teken <MatchIcon name="average" /> is de gemiddelde score.
        </Text>
        <YearCards
          figure={tableColumns.average}
          label="Maand"
          name="Fankwis"
          years={byYear(archive).map(({ months, year: archiveYear }) => ({
            rows: months.map((item) => ({
              cells: [averageCell(figures.get(item.id), item)],
              // The card heading holds the year, but a link read out of its card needs it too.
              display: (
                <>
                  {monthName(item.month)}
                  <Text as="span" className="hf-visually-hidden">{` ${item.year}`}</Text>
                </>
              ),
              header: monthName(item.month),
              href: monthPath(item.year, item.month),
            })),
            year: archiveYear,
          }))}
        />
      </Page.Cell>
      <GameSide
        cards={{
          lastRound:
            latest === undefined ? null : (
              <LastRound entry={latestEntry} figures={figures.get(latest.id)} month={latest} />
            ),
          rules: <FantestRulesCard />,
          statistics:
            archiveFigures === undefined ? null : (
              <GameStatisticsCard
                extra={[{ figure: formatNumber(archiveFigures.played), label: 'keer gespeeld, toen' }]}
                figures={{
                  archive: {
                    count: archiveFigures.quizzes,
                    label: 'quizzen in het archief van de Fansite, 2001 tot 2005',
                  },
                }}
                game="fantest"
              />
            ),
        }}
        label="De cijfers en de spelregels"
        loggedIn={supporter !== undefined}
      />
    </Page.Main>
  )
}

/**
 * The average of a month as a fan reads it: tenths with a decimal comma. A month without one
 * (too few took part) has a dash, which a screen reader says as "geen gemiddelde".
 */
function averageCell(figures: MonthFigures | undefined, month: ArchiveMonth) {
  const tenths = month.source === 'oude-fansite' ? month.averageTenths : averageOf(figures)

  return tenths === undefined
    ? { sortValue: null, spoken: 'geen gemiddelde', text: '–' }
    : { sortValue: tenths, text: averageText(tenths) }
}

/** The months by year: the newest first, in the years and in each year. */
function byYear(months: readonly ArchiveMonth[]) {
  const years = new Map<number, ArchiveMonth[]>()

  for (const month of months) {
    years.set(month.year, [...(years.get(month.year) ?? []), month])
  }

  return [...years]
    .sort(([a], [b]) => b - a)
    .map(([year, list]) => ({ months: list.sort((a, b) => b.month - a.month), year }))
}

/** What stands under the introduction, for who is looking. */
function cardOf(
  quiz: MonthQuiz,
  supporter: Awaited<ReturnType<typeof currentSupporter>>,
  entry: undefined | { score: number },
  month: string,
) {
  if (supporter === undefined) {
    return <PageLogIn level={3} message="Log in om mee te doen." returnTo={fantestPath} />
  }

  if (!mayTakePart(supporter)) {
    return <BlockedCard />
  }

  if (entry !== undefined) {
    return <ScoreCard questions={quiz.questions.length} score={entry.score} />
  }

  return (
    <>
      <Text>
        Kies bij elke vraag één antwoord. Je doet één keer mee: wat je verstuurt, kun je niet meer wijzigen. Daarna zie
        je je score.
      </Text>
      <MonthQuizForm month={month} questions={quiz.questions} version={quiz.version} />
    </>
  )
}

/** The card "Spelregels" beside the game. The Fankwis has no page of rules, so no link. */
function FantestRulesCard() {
  return (
    <RulesCard game="fantest">
      <Text>
        Elke maand beantwoord je tien vragen over sc Heerenveen. Je kunt de Fankwis van de lopende maand één keer doen.
        Oude quizzen speel je na, zonder dat we je score bewaren.
      </Text>
    </RulesCard>
  )
}

/**
 * The card "Vorige ronde" of the Fankwis (#2269): the last quiz of the editors that is over,
 * the score of the supporter when they played it, how everybody did and the way to the right
 * answers.
 */
function LastRound({
  entry,
  figures,
  month,
}: {
  entry: undefined | { score: number }
  figures: MonthFigures | undefined
  month: ArchiveMonth
}) {
  const when = monthTitle(month.year, month.month)
  const name = when.split(' ')[0] ?? when
  const average = averageOf(figures)
  const participants = figures?.participants ?? 0

  return (
    <LastRoundCard game="fantest">
      <Text>
        {`Fankwis ${name}: `}
        {entry === undefined ? (
          'je deed niet mee.'
        ) : (
          <>
            {'jij had '}
            <Tag tone="highlight">{`${entry.score} van ${month.questions}`}</Tag>
          </>
        )}
      </Text>
      {figures === undefined || average === undefined || participants < quizMinimum ? (
        <Text appearance="meta">{participantsText(participants)}.</Text>
      ) : (
        <Text appearance="meta">{`Gemiddeld ${averageText(average)}, van ${formatNumber(participants)} fans.`}</Text>
      )}
      <CardLink href={monthPath(month.year, month.month)}>{`Goede antwoorden van ${name}`}</CardLink>
    </LastRoundCard>
  )
}

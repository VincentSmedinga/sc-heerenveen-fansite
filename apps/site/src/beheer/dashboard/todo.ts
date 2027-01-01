// What Te doen on the start of the admin lists (issue 3062): the failing imports for the owner,
// then what waits for a decision, then the step of the match that is up now. The counts are
// read one after the other, never many at once (issue 2406).
import type { Database } from '@fansite/db/client'
import type { AdminRole } from '@fansite/db/schema'
import type { Task } from '@fansite/design-system'

import { readFailingImports } from '@fansite/db/failing-imports'
import { countWaitingFieldDifferences } from '@fansite/db/player-field-differences'
import { countWaitingStatDifferences } from '@fansite/db/player-stat-differences'
import { seasonOf } from '@fansite/db/season'

import { readerMessagesPath } from '#src/app/beheer/lezerspost/paths'
import { tribunePath } from '#src/app/beheer/tribune/paths'
import { listPath, matchesPath } from '#src/app/beheer/wedstrijden/paths'

import { countFanStories, oldestWaitingStory } from '../fan-stories'
import { countHeldChanges, countWaitingDifferences, oldestHeldChange } from '../match-entries'
import { countRecordsToCheck } from '../match-records'
import { plural } from '../plural'
import { fieldDifferencesPath, statDifferencesPath } from '../quality'
import { countOpenReaderMessages, oldestOpenReaderMessage } from '../reader-messages'
import { readStartStep } from '../up-next'
import { fromMoment, kickoffMoment, oldestMoment, sinceMoment } from './moments'

/** The page with the sources and their feeds, where a failing import is seen. */
const sourcesPath = '/bronnen'

/** The tasks of `role`, the most urgent first. Only the owner sees the failing imports. */
export async function readTasks(db: Database, role: AdminRole, now = new Date()): Promise<Task[]> {
  const storing = role === 'owner' ? await failingTasks(db, now) : []
  const waiting = await waitingTasks(db, now)
  const match = await matchTasks(db, now)

  return [...storing, ...waiting, ...match]
}

async function failingTasks(db: Database, now: Date): Promise<Task[]> {
  const failing = await readFailingImports(db, now)

  return failing.map(({ label, since }) => ({
    href: sourcesPath,
    label: `${label} mislukt`,
    moment: sinceMoment(since, now),
    tag: 'Storing',
    tone: 'attention',
  }))
}

/** The step of the card Aan de beurt, with the kick-off of its match. */
async function matchTasks(db: Database, now: Date): Promise<Task[]> {
  const found = await readStartStep(db, now)

  return found === undefined
    ? []
    : [
        {
          href: found.href,
          label: found.label,
          moment: kickoffMoment(found.matchDate, found.kickoffAt, now),
          tag: 'Wedstrijd',
          tone: 'todo',
        },
      ]
}

async function waitingTasks(db: Database, now: Date): Promise<Task[]> {
  // The season of a line of the matches or the players: this one if it has any, else the
  // newest season that has.
  const current = seasonOf(now)
  const seasonIn = (seasons: readonly string[]) => (seasons.includes(current) ? current : seasons[0])
  const matchList = (seasons: readonly string[]) => {
    const season = seasonIn(seasons)

    return season === undefined ? matchesPath : listPath(season, { todo: true })
  }
  const tasks: Task[] = []
  const add = (total: number, href: string, words: [string, string], moment?: string) => {
    if (total > 0) {
      tasks.push({ href, label: plural(total, ...words), moment, tag: 'Wacht op jou', tone: 'todo' })
    }
  }

  const messages = await countOpenReaderMessages(db)
  const oldestMessage = messages > 0 ? await oldestOpenReaderMessage(db) : undefined

  add(
    messages,
    readerMessagesPath,
    ['bericht van een bezoeker', 'berichten van bezoekers'],
    oldestMessage && oldestMoment(oldestMessage, now),
  )

  const stories = (await countFanStories(db)).wachtend
  const oldestStory = stories > 0 ? await oldestWaitingStory(db) : undefined

  add(
    stories,
    tribunePath,
    ['stukje van Fan ’e tribune', 'stukjes van Fan ’e tribune'],
    oldestStory && fromMoment(oldestStory, now),
  )

  const { fansite, wikipedia } = await countWaitingDifferences(db)

  add(wikipedia.total, matchList(wikipedia.seasons), ['afwijking van Wikipedia', 'afwijkingen van Wikipedia'])
  add(fansite.total, matchList(fansite.seasons), [
    'verschil uit het archief van de Fansite',
    'verschillen uit het archief van de Fansite',
  ])

  const held = await countHeldChanges(db)
  const oldestHeld = held.total > 0 ? await oldestHeldChange(db) : undefined

  add(
    held.total,
    matchList(held.seasons),
    ['wijziging van Wikipedia', 'wijzigingen van Wikipedia'],
    oldestHeld && fromMoment(oldestHeld, now),
  )

  const bySeason = async (counts: Map<string, number>, path: (season: string) => string, words: [string, string]) => {
    const season = seasonIn([...counts.keys()].sort().reverse())

    if (season !== undefined) {
      add(
        [...counts.values()].reduce((sum, total) => sum + total, 0),
        path(season),
        words,
      )
    }
  }

  await bySeason(await countWaitingStatDifferences(db), statDifferencesPath, [
    'spelerscijfer verschilt',
    'spelerscijfers verschillen',
  ])
  await bySeason(await countWaitingFieldDifferences(db), fieldDifferencesPath, [
    'spelersgegeven verschilt',
    'spelersgegevens verschillen',
  ])

  const wrong = await countRecordsToCheck(db)

  add(wrong.total, matchList(wrong.seasons), [
    'wedstrijd met gegevens die niet kloppen',
    'wedstrijden met gegevens die niet kloppen',
  ])

  return tasks
}

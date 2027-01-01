// What Te doen on the start of the admin lists (issue 3062): what is wrong with the site for
// the owner (issue 3064), then what waits for a decision, then the step of the match that is up
// now. The counts are read one after the other, never many at once (issue 2406).
import type { Database } from '@fansite/db/client'
import type { Task } from '@fansite/design-system'

import { countWaitingFieldDifferences } from '@fansite/db/player-field-differences'
import { countWaitingStatDifferences } from '@fansite/db/player-stat-differences'
import { seasonOf } from '@fansite/db/season'

import { readerMessagesPath } from '#src/app/beheer/lezerspost/paths'
import { standPath } from '#src/app/beheer/stand/paths'
import { tribunePath } from '#src/app/beheer/tribune/paths'
import { listPath, matchesPath } from '#src/app/beheer/wedstrijden/paths'

import { countFanStories, oldestWaitingStory } from '../fan-stories'
import { countHeldChanges, countWaitingDifferences, oldestHeldChange } from '../match-entries'
import { countRecordsToCheck } from '../match-records'
import { plural } from '../plural'
import { fieldDifferencesPath, statDifferencesPath } from '../quality'
import { countOpenReaderMessages, oldestOpenReaderMessage } from '../reader-messages'
import { clockText, type deployNames, siteFaults, type SiteStatus, waitingRelease } from '../site-status-page'
import { readStartStep } from '../up-next'
import { fromMoment, kickoffMoment, oldestMoment, sinceMoment } from './moments'

/**
 * The tasks, the most urgent first. `site` is how the site runs, which only the owner may see:
 * leave it out for anyone else, and no fault of the site is listed.
 */
export async function readTasks(db: Database, site: SiteStatus | undefined, now = new Date()): Promise<Task[]> {
  const storing = site === undefined ? [] : faultTasks(site, now)
  const waiting = await waitingTasks(db, now)
  const release = site === undefined ? [] : releaseTasks(site)
  const match = await matchTasks(db, now)

  return [...storing, ...waiting, ...release, ...match]
}

/** The release that waits for its lines for the page Updates (issue 3065). */
function releaseTasks(site: SiteStatus): Task[] {
  const release = waitingRelease(site)

  return release === undefined
    ? []
    : [
        {
          href: standPath,
          label: `Versie ${release.version} wacht op regels voor Updates`,
          moment: plural(release.changes, 'wijziging', 'wijzigingen'),
          tag: 'Wacht op jou',
          tone: 'todo',
        },
      ]
}

const deployFaults = {
  acceptance: 'De deploy naar acceptatie is mislukt',
  production: 'De deploy naar productie is mislukt',
  storybook: 'De publicatie van Storybook is mislukt',
} as const satisfies Record<keyof typeof deployNames, string>

/** The failing imports, and then what is wrong with the server or its figures. */
function faultTasks(site: SiteStatus, now: Date): Task[] {
  const { backup, deploys, memory, staleSince, storage } = siteFaults(site, now)
  const task = (label: string, moment: string | undefined): Task => ({
    href: standPath,
    label,
    moment,
    tag: 'Storing',
    tone: 'attention',
  })
  const tasks = site.imports.failing.map(({ label, since }) => task(`${label} mislukt`, sinceMoment(since, now)))

  tasks.push(...deploys.map(({ at, key }) => task(deployFaults[key], sinceMoment(at, now))))

  if (staleSince !== undefined) {
    tasks.push(task('De stand van de site is niet bijgewerkt', sinceMoment(staleSince, now)))
  }

  if (backup.state === 'missing') {
    tasks.push(task('De back-up van de database is niet gemaakt', backup.since && sinceMoment(backup.since, now)))
  }

  // The table keeps the last measurement only, so the moment is when it was measured.
  for (const [name, usage] of [
    ['Geheugen van de server', memory],
    ['Opslag op de server', storage],
  ] as const) {
    if (usage.state === 'full') {
      tasks.push(task(`${name} voor ${usage.percent}% vol`, `gemeten ${clockText(usage.at, now)}`))
    }
  }

  return tasks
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

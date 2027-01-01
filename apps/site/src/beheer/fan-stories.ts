import type { Database } from '@fansite/db/client'

import { listLoggedActions } from '@fansite/db/audit-log'
import { type StoryStatus, supporters, supporterStories } from '@fansite/db/schema'
import { and, count, desc, eq, isNull, min, ne, or } from 'drizzle-orm'
import { createHash } from 'node:crypto'

import { isAboutPlayerWithoutPage } from '../fans/story-name'
import { readStorySubjects, type StorySubject } from '../fans/story-subject'
import { recordAction } from './audit-log'

// What the editors do with the stories of fans (Fan ’e tribune, issue 2231): read them,
// approve or refuse them, and take an approved one off the site. They never change the text.
// Every decision writes a line in the log of the admin in the same transaction, with who did it
// and the number of the story, and never its text, a screen name or an address. The log is also
// where the screen reads who judged a story and when.

/** The views of the screen: the value of `?toon=` and the status it lists. */
export const storyViews = {
  'niet-geplaatst': 'rejected',
  'op-de-site': 'approved',
  wachtend: 'waiting',
} as const satisfies Record<string, StoryStatus>

export type StoryView = keyof typeof storyViews

/** The view of a `?toon=`: without one, and for anything else, what waits. */
export const storyViewOf = (value: unknown): StoryView =>
  typeof value === 'string' && Object.hasOwn(storyViews, value) ? (value as StoryView) : 'wachtend'

export const viewOfStatus: Readonly<Record<StoryStatus, StoryView>> = {
  approved: 'op-de-site',
  rejected: 'niet-geplaatst',
  waiting: 'wachtend',
}

/** What an editor decides, and the status that takes. */
export const storyDecisions = {
  approve: { action: 'story.approve', from: ['waiting', 'rejected'], to: 'approved' },
  reject: { action: 'story.reject', from: ['waiting'], to: 'rejected' },
  remove: { action: 'story.remove', from: ['approved'], to: 'rejected' },
} as const

/** What a decision led to. */
export type DecideResult = { answer: 'changed'; status: StoryStatus } | { answer: 'done' | 'gone' }

/** A story as the admin shows it. */
export type FanStory = {
  /** Who judged it and when; `null` for a waiting story and when the log has no line. */
  decided: null | { at: Date; by: string }
  id: number
  screenName: string
  status: StoryStatus
  /** The match or the player it is about. */
  subject: StorySubject
  submittedAt: Date
  text: string
  /** Stands for the text that is shown, so a decision never holds for another one. */
  version: string
}

export type StoryDecision = keyof typeof storyDecisions

export const storyVersion = (text: string) => createHash('sha256').update(text).digest('hex')

/** The waiting stories of accounts that are not blocked: the queue. */
const queue = and(eq(supporterStories.status, 'waiting'), isNull(supporters.disabledAt))

/** How many stories each view holds. */
export async function countFanStories(db: Database): Promise<Record<StoryView, number>> {
  const rows = await db
    .select({ status: supporterStories.status, total: count() })
    .from(supporterStories)
    .innerJoin(supporters, eq(supporters.id, supporterStories.supporterId))
    .where(or(ne(supporterStories.status, 'waiting'), queue))
    .groupBy(supporterStories.status)
  const totals = new Map(rows.map(({ status, total }) => [status, total]))

  return {
    'niet-geplaatst': totals.get('rejected') ?? 0,
    'op-de-site': totals.get('approved') ?? 0,
    wachtend: totals.get('waiting') ?? 0,
  }
}

/**
 * Takes a decision on a story. `version` stands for the text the editor saw: when the fan has
 * changed it since, nothing happens (`changed`, with the status it has now). `seen` is the
 * status of the view the editor was on: a story that another editor moved since is `gone`, as
 * is one that no longer exists or that the decision doesn't fit. The same decision twice is
 * done once.
 */
export async function decideStory(
  db: Database,
  userId: number,
  { decision, id, seen, version }: { decision: StoryDecision; id: number; seen: StoryStatus; version: string },
  now = new Date(),
): Promise<DecideResult> {
  const { action, from, to } = storyDecisions[decision]

  return db.transaction(async (tx) => {
    const [story] = await tx
      .select({
        status: supporterStories.status,
        supporterId: supporterStories.supporterId,
        text: supporterStories.text,
      })
      .from(supporterStories)
      .where(eq(supporterStories.id, id))
      .for('update')

    if (story === undefined) {
      return { answer: 'gone' }
    }

    if (storyVersion(story.text) !== version) {
      return { answer: 'changed', status: story.status }
    }

    if (story.status === to) {
      return { answer: 'done' }
    }

    if (story.status !== seen || !(from as readonly StoryStatus[]).includes(story.status)) {
      return { answer: 'gone' }
    }

    if (story.status === 'waiting') {
      const [account] = await tx
        .select({ disabledAt: supporters.disabledAt })
        .from(supporters)
        .where(eq(supporters.id, story.supporterId))

      // A blocked account has no story in the queue.
      if (account === undefined || account.disabledAt !== null) {
        return { answer: 'gone' }
      }
    }

    await tx.update(supporterStories).set({ status: to }).where(eq(supporterStories.id, id))
    await recordAction(tx, { action, itemId: id, userId }, now)

    return { answer: 'done' }
  })
}

/** Whether the story is about a player whose page does not exist, so nobody sees it. */
export async function isHiddenStory(db: Database, id: number) {
  const [story] = await readStories(db, eq(supporterStories.id, id))

  return story !== undefined && isAboutPlayerWithoutPage(story.subject)
}

/** The stories of a view: the queue oldest first, the others with the last decision first. */
export async function listFanStories(db: Database, view: StoryView): Promise<FanStory[]> {
  const status = storyViews[view]
  const stories = await readStories(db, view === 'wachtend' ? queue : eq(supporterStories.status, status))

  return view === 'wachtend'
    ? stories.reverse()
    : stories.sort((a, b) => (b.decided?.at.getTime() ?? 0) - (a.decided?.at.getTime() ?? 0))
}

/** The stories of one account, the newest first. */
export async function listStoriesOfSupporter(db: Database, supporterId: number) {
  return readStories(db, eq(supporterStories.supporterId, supporterId))
}

/** When the story that has waited longest was sent, for Te doen. */
export async function oldestWaitingStory(db: Pick<Database, 'select'>): Promise<Date | undefined> {
  const [row] = await db
    .select({ at: min(supporterStories.submittedAt) })
    .from(supporterStories)
    .innerJoin(supporters, eq(supporters.id, supporterStories.supporterId))
    .where(queue)

  return row?.at ?? undefined
}

/** The last decision of each story, with the first name of the account that took it. */
async function readDecisions(db: Database, ids: number[]) {
  const decisions = new Map<number, { at: Date; by: string }>()

  if (ids.length === 0) {
    return decisions
  }

  const rows = await listLoggedActions(db, ids, ['story.approve', 'story.reject', 'story.remove'])

  for (const { at, firstName, itemId } of rows) {
    decisions.set(itemId, { at, by: firstName === null || firstName === '' ? 'een redacteur' : firstName })
  }

  return decisions
}

async function readStories(db: Database, where: ReturnType<typeof eq> | undefined): Promise<FanStory[]> {
  const rows = await db
    .select({
      id: supporterStories.id,
      matchId: supporterStories.matchId,
      personId: supporterStories.personId,
      screenName: supporters.screenName,
      status: supporterStories.status,
      submittedAt: supporterStories.submittedAt,
      text: supporterStories.text,
    })
    .from(supporterStories)
    .innerJoin(supporters, eq(supporters.id, supporterStories.supporterId))
    .where(where)
    .orderBy(desc(supporterStories.submittedAt), desc(supporterStories.id))
  const subjects = await readStorySubjects(db, rows)
  const decisions = await readDecisions(
    db,
    rows.filter((row) => row.status !== 'waiting').map((row) => row.id),
  )

  return rows.map(({ id, screenName, status, submittedAt, text }, index) => ({
    decided: status === 'waiting' ? null : (decisions.get(id) ?? null),
    id,
    screenName,
    status,
    subject: subjects[index]!,
    submittedAt,
    text,
    version: storyVersion(text),
  }))
}

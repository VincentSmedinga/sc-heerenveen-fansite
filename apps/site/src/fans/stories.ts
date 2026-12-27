import type { Database } from '@fansite/db/client'

import { phaseOf } from '@fansite/db/match-reports'
import { clubs, type Match, matches, players, type StoryStatus, supporters, supporterStories } from '@fansite/db/schema'
import { utcToAmsterdam } from '@fansite/db/season'
import { tookPart } from '@fansite/db/took-part'
import { and, count, countDistinct, desc, eq, exists, inArray, isNull, or, sql } from 'drizzle-orm'
import { QueryBuilder } from 'drizzle-orm/mysql-core'

import { getPreviewMatch, getPublicReport, getUnknownResultMatch, parseReportSlug } from '../report-data'
import { seasonSlug } from '../seasons'
import { playerStoryPath, storyPath, storySendsPerDay } from './stories-form'
import { readStorySubjects, type StoryAbout, type StorySubject } from './story-subject'
import { mayTakePart, mayTakePartCondition } from './take-part'

// The stories of fans at a match or a player (Fan ’e tribune, #2230, #2233). A fan has at most
// one story for a match and one for a player. The writes of one fan go one after the other,
// because each locks the row of the account first: so two sends at once make one story and
// count one limit.

/** A public story with what it is about, for the page of Fan ’e tribune (#2275). */
export type LatestStory = PublicStory & { subject: StorySubject }

/** A story of a fan, with what it is about. */
export type OwnStory = {
  /** The address of the form of the story. */
  path: string
  status: StoryStatus
  subject: StorySubject
  submittedAt: Date
  text: string
}

/** A story as the public pages show it: of the account, only the screen name. */
export type PublicStory = { id: number; screenName: string; submittedAt: Date; text: string }

export type SaveResult = 'blocked' | 'exists' | 'limited' | 'saved' | 'unchanged'

/**
 * The condition for what visitors may see: a story at a match, or at a player with a page, so
 * one who took part in a season (issue 2420).
 */
const aboutMatchOrPlayerWithPage = or(
  isNull(supporterStories.personId),
  exists(
    new QueryBuilder()
      .select({ one: sql`1` })
      .from(players)
      .where(and(eq(players.personId, supporterStories.personId), tookPart())),
  ),
)

/** The stories about one match or one person. */
const isAbout = (about: StoryAbout) =>
  about.matchId === undefined
    ? eq(supporterStories.personId, about.personId)
    : eq(supporterStories.matchId, about.matchId)

/** Deletes the story of a fan at a match or a player, also for a blocked account. */
export async function deleteStory(db: Database, supporterId: number, about: StoryAbout) {
  await db.delete(supporterStories).where(and(eq(supporterStories.supporterId, supporterId), isAbout(about)))
}

/**
 * The story of a fan at the player of the address, or undefined. Like `findOwnStory`, it
 * doesn't ask whether the player still has a page.
 */
export async function findOwnPlayerStory(db: Database, supporterId: number, slug: string) {
  const path = playerStoryPath(slug)

  return (await listStories(db, supporterId)).find((story) => story.path === path)
}

/**
 * The story of a fan at the match of the address, or undefined. It doesn't ask whether the
 * match still has a page, so a fan can always see and delete what they wrote.
 */
export async function findOwnStory(db: Database, supporterId: number, season: string, slug: string) {
  const address = parseReportSlug(slug)

  if (address === undefined) {
    return undefined
  }

  const path = storyPath(seasonSlug(season), slug)

  return (await listStories(db, supporterId)).find((story) => story.path === path)
}

/**
 * The match of the address when a fan can write a story at it: it has a page on the site (a
 * report, a Voorbeschouwing, "Uitslag onbekend" or a result without a report) and it has begun.
 */
export async function findStoryMatch(season: string, slug: string, now = new Date()): Promise<Match | undefined> {
  const found =
    (await getPublicReport(season, slug)) ??
    (await getUnknownResultMatch(season, slug)) ??
    (await getPreviewMatch(season, slug))

  return found !== undefined && hasBegun(found.match, now) ? found.match : undefined
}

/** Whether the match has begun: it has a result, or it is past its kick-off. */
export function hasBegun(match: Pick<Match, 'kickoffAt' | 'matchDate' | 'status'>, now: Date) {
  return match.status === 'played' || match.status === 'result_unknown' || phaseOf(match, now) === 'live'
}

/** Whether the fan has no send left today. */
export async function isAtLimit(db: Database, supporterId: number, now = new Date()) {
  const [account] = await db
    .select({ sends: supporters.storySends, sendsOn: supporters.storySendsOn })
    .from(supporters)
    .where(eq(supporters.id, supporterId))

  return account !== undefined && account.sendsOn === utcToAmsterdam(now).day && account.sends >= storySendsPerDay
}

/**
 * The address of the form for the newest match a fan can write about (#2275), or undefined when
 * there is none. It looks at the newest few played matches, because a match without a page of
 * its own has no form.
 */
export async function latestStoryMatchPath(db: Database, now = new Date()) {
  const rows = await db
    .select({ clubSlug: clubs.slug, matchDate: matches.matchDate, season: matches.season })
    .from(matches)
    .innerJoin(clubs, eq(clubs.id, matches.clubId))
    .where(inArray(matches.status, ['played', 'result_unknown']))
    .orderBy(desc(matches.matchDate))
    .limit(5)

  for (const { clubSlug, matchDate, season } of rows) {
    const slug = `${matchDate}-${clubSlug}`

    if ((await findStoryMatch(season, slug, now)) !== undefined) {
      return storyPath(seasonSlug(season), slug)
    }
  }

  return undefined
}

/**
 * The newest stories the public may read, of every match and every player with a page: what the
 * editors approved, of an account that is not blocked, the newest first (#2275).
 */
export async function listLatestStories(db: Database, limit: number): Promise<LatestStory[]> {
  const rows = await db
    .select({
      id: supporterStories.id,
      matchId: supporterStories.matchId,
      personId: supporterStories.personId,
      screenName: supporters.screenName,
      submittedAt: supporterStories.submittedAt,
      text: supporterStories.text,
    })
    .from(supporterStories)
    .innerJoin(supporters, eq(supporters.id, supporterStories.supporterId))
    .where(and(eq(supporterStories.status, 'approved'), mayTakePartCondition, aboutMatchOrPlayerWithPage))
    .orderBy(desc(supporterStories.submittedAt), desc(supporterStories.id))
    .limit(limit)
  const subjects = await readStorySubjects(db, rows)

  return rows.map(({ id, screenName, submittedAt, text }, index) => ({
    id,
    screenName,
    subject: subjects[index]!,
    submittedAt,
    text,
  }))
}

/**
 * The stories the public pages show at a match or a player: what the editors approved, of an
 * account that is not blocked, the newest first (#2232).
 */
export async function listPublicStories(db: Database, about: StoryAbout): Promise<PublicStory[]> {
  return db
    .select({
      id: supporterStories.id,
      screenName: supporters.screenName,
      submittedAt: supporterStories.submittedAt,
      text: supporterStories.text,
    })
    .from(supporterStories)
    .innerJoin(supporters, eq(supporters.id, supporterStories.supporterId))
    .where(and(isAbout(about), eq(supporterStories.status, 'approved'), mayTakePartCondition))
    .orderBy(desc(supporterStories.submittedAt), desc(supporterStories.id))
}

/** The stories of a fan, the newest first. */
export async function listStories(db: Database, supporterId: number): Promise<OwnStory[]> {
  const rows = await db
    .select({
      matchId: supporterStories.matchId,
      personId: supporterStories.personId,
      status: supporterStories.status,
      submittedAt: supporterStories.submittedAt,
      text: supporterStories.text,
    })
    .from(supporterStories)
    .where(eq(supporterStories.supporterId, supporterId))
    .orderBy(desc(supporterStories.submittedAt), desc(supporterStories.id))
  const subjects = await readStorySubjects(db, rows)

  return rows.map(({ status, submittedAt, text }, index) => {
    const subject = subjects[index]!

    return { path: subject.formPath, status, subject, submittedAt, text }
  })
}

/**
 * Stores a story that passed `storyError`, and it waits for the editors again. `create` is a
 * send of the form for a fan without a story: when there is one with another text by now, it
 * stays as it is (`exists`). `change` changes the story, or makes it anew when it is gone.
 * Nothing is counted when the text is what is stored already.
 */
export async function saveStory(
  db: Database,
  {
    mode,
    now = new Date(),
    supporterId,
    text,
    ...about
  }: StoryAbout & { mode: 'change' | 'create'; now?: Date; supporterId: number; text: string },
): Promise<SaveResult> {
  return db.transaction(async (tx) => {
    const [account] = await tx
      .select({ disabledAt: supporters.disabledAt, sends: supporters.storySends, sendsOn: supporters.storySendsOn })
      .from(supporters)
      .where(eq(supporters.id, supporterId))
      .for('update')

    if (account === undefined || !mayTakePart(account)) {
      return 'blocked'
    }

    const own = and(eq(supporterStories.supporterId, supporterId), isAbout(about as StoryAbout))
    const [stored] = await tx.select({ text: supporterStories.text }).from(supporterStories).where(own)

    if (stored?.text === text) {
      // A second click on the send button finds the story of the first.
      return mode === 'create' ? 'saved' : 'unchanged'
    }

    if (stored !== undefined && mode === 'create') {
      return 'exists'
    }

    const day = utcToAmsterdam(now).day
    const sends = account.sendsOn === day ? account.sends : 0

    if (sends >= storySendsPerDay) {
      return 'limited'
    }

    const story = { status: 'waiting' as const, submittedAt: now, text }

    if (stored === undefined) {
      await tx.insert(supporterStories).values({ ...story, ...about, supporterId })
    } else {
      await tx.update(supporterStories).set(story).where(own)
    }

    await tx
      .update(supporters)
      .set({ storySends: sends + 1, storySendsOn: day })
      .where(eq(supporters.id, supporterId))

    return 'saved'
  })
}

/** What "In cijfers" of Fan ’e tribune counts: the stories and what they are about. */
export async function storyFigures(db: Database) {
  const [row] = await db
    .select({
      matches: countDistinct(supporterStories.matchId),
      players: countDistinct(supporterStories.personId),
      stories: count(),
    })
    .from(supporterStories)
    .innerJoin(supporters, eq(supporters.id, supporterStories.supporterId))
    .where(and(eq(supporterStories.status, 'approved'), mayTakePartCondition, aboutMatchOrPlayerWithPage))

  return { matches: row?.matches ?? 0, players: row?.players ?? 0, stories: row?.stories ?? 0 }
}

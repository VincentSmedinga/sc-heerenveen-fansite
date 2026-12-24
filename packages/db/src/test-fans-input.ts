import type { Database } from './client.ts'

import { clearedAuditActions } from './clear-fans-input.ts'
import { withClubs } from './clubs.ts'
import {
  adminUsers,
  auditLog,
  coachRatings,
  fantasyPicks,
  fantasyPlayerLines,
  matchAppearances,
  matchCoachRatings,
  matches,
  matchPlayerRatings,
  matchPredictionCounts,
  matchReports,
  playerRatings,
  players,
  predictions,
  quizEntries,
  quizQuestions,
  quizzes,
  staff,
  supporterBlockedAddresses,
  supporterLoginLinks,
  supporterReminders,
  supporters,
  supporterSessions,
  supporterStories,
} from './schema.ts'

/**
 * One row in every table of the games of Fans, the rows of the old fansite next to them and the
 * accounts around them. The tests of the clearing of acceptance (clear-fans-input.test.ts) and
 * of the SQL of docs/productie.md (production-copy.test.ts) start from it.
 */
export async function fillFansInput(db: Database) {
  const [fan] = await db
    .insert(supporters)
    .values({ email: 'fan@example.org', remindByEmail: true, screenName: 'Fan', screenNameKey: 'fan' })
    .$returningId()
  const [editor] = await db.insert(adminUsers).values({ email: 'editor@example.org', role: 'editor' }).$returningId()
  const [row] = await withClubs(db, [
    {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 1,
      home: true,
      kickoffAt: new Date('2026-12-19T19:30:00Z'),
      matchDate: '2026-12-19',
      opponent: 'Testdorp FC',
      round: 'Speelronde 1',
      season: '2026/27',
      status: 'played',
    },
  ])
  const [match] = await db.insert(matches).values(row!).$returningId()
  await db.insert(matchReports).values({ matchId: match!.id, opponentComplete: true, status: 'klaar' })

  const [player] = await db
    .insert(players)
    .values({
      position: 'doelman',
      searchTerm: 'Zeno Keeper',
      season: '2026/27',
      source: 'selectie',
      sourceName: 'Zeno',
    })
    .$returningId()
  const [appearance] = await db
    .insert(matchAppearances)
    .values({
      matchId: match!.id,
      ours: true,
      place: 1,
      playerId: player!.id,
      shirtNumber: 1,
      sourceName: 'Zeno',
      starter: true,
    })
    .$returningId()
  const [coach] = await db
    .insert(staff)
    .values({ name: 'Test Trainer', role: 'coach', startDate: '2026-01-01', startPrecision: 'day' })
    .$returningId()
  const matchId = match!.id
  const supporterId = fan!.id

  await db.insert(predictions).values({
    fullTimeAway: 0,
    fullTimeHome: 1,
    halftimeAway: 0,
    halftimeHome: 0,
    matchId,
    supporterId,
  })
  await db.insert(fantasyPicks).values({
    matchId,
    player1Id: player!.id,
    player2Id: player!.id,
    player3Id: player!.id,
    player4Id: player!.id,
    supporterId,
  })
  await db.insert(fantasyPlayerLines).values({ line: 'doelman', playerId: player!.id })
  await db.insert(playerRatings).values({ appearanceId: appearance!.id, grade: 7, supporterId })
  await db.insert(coachRatings).values({ grade: 6.5, matchId, staffId: coach!.id, supporterId })
  await db.insert(matchPlayerRatings).values([
    { average: '7.00', matchId, playerId: player!.id, ratingCount: 3, source: 'fans', spread: '0.50' },
    { average: '6.00', matchId, playerId: player!.id, ratingCount: 9, source: 'oude-fansite', spread: '0.50' },
  ])
  await db.insert(matchCoachRatings).values([
    { average: '7.00', matchId, ratingCount: 3, source: 'fans', spread: '0.50', staffId: coach!.id },
    { average: '6.00', matchId, ratingCount: 9, source: 'oude-fansite', spread: '0.50', staffId: coach!.id },
  ])

  const [editorsQuiz] = await db
    .insert(quizzes)
    .values({ averageScoreTenths: 61, month: 11, participants: 4, source: 'redactie', status: 'published', year: 2026 })
    .$returningId()
  const [oldQuiz] = await db
    .insert(quizzes)
    .values({
      averageScoreTenths: 55,
      month: 3,
      participants: 800,
      source: 'oude-fansite',
      status: 'published',
      year: 2003,
    })
    .$returningId()

  await db.insert(quizQuestions).values({
    allCorrect: false,
    answers: ['a', 'b', 'c', 'd'],
    correctAnswer: 1,
    position: 1,
    quizId: editorsQuiz!.id,
    text: 'Vraag?',
  })
  await db.insert(quizEntries).values({
    answers: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    quizId: editorsQuiz!.id,
    score: 10,
    submittedAt: new Date('2026-11-20T10:00:00Z'),
    supporterId,
  })
  await db.insert(supporterStories).values({
    matchId,
    status: 'approved',
    submittedAt: new Date('2026-12-19T20:00:00Z'),
    supporterId,
    text: 'Een verhaal.',
  })
  await db.insert(supporterReminders).values({ matchId, supporterId })
  await db.insert(auditLog).values(
    [...clearedAuditActions, 'article.publish' as const].map((action) => ({
      action,
      createdAt: new Date('2026-12-19T21:00:00Z'),
      itemId: 1,
      userId: editor!.id,
    })),
  )

  // What stays.
  await db.insert(supporterBlockedAddresses).values({ addressHash: 'a'.repeat(64), blockedAt: new Date() })
  await db.insert(supporterSessions).values({
    createdAt: new Date(),
    lastSeenAt: new Date(),
    tokenHash: 'b'.repeat(64),
    userId: supporterId,
  })
  await db
    .insert(supporterLoginLinks)
    .values({ expiresAt: new Date(Date.now() + 3600_000), tokenHash: 'c'.repeat(64), userId: supporterId })
  await db.insert(matchPredictionCounts).values({
    away: 0,
    home: 1,
    kind: 'full_time',
    matchId,
    predictionCount: 3,
    source: 'oude-fansite',
  })

  return { editorsQuiz: editorsQuiz!.id, oldQuiz: oldQuiz!.id }
}

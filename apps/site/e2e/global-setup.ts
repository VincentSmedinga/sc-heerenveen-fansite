import { addAdmin } from './admin'
import { addAllTime } from './all-time'
import { addArticles } from './articles'
import { addClubNames } from './club-names'
import { addClubScorers } from './club-scorers'
import { addDiscussions } from './discussions'
import { addEarlierSeason } from './earlier-season'
import { addEarlierSquad } from './earlier-squad'
import { addEpisodes } from './episodes'
import { addFantest } from './fantest'
import { addFinalPlaces } from './final-places'
import { addHattricks } from './hattricks'
import { addHeadlines } from './headlines'
import { addHeldChange } from './held-changes'
import { addIncompleteReport } from './incomplete-report'
import { addLiveReport } from './live-report'
import { addLongScoreList } from './long-score-list'
import { addOlderMeetings } from './older-meetings'
import { addPersons } from './persons'
import { addSeasonLineUps } from './season-line-ups'
import { addStadiums } from './stadiums'
import { addStandings } from './standings'
import { addTestSources } from './test-sources'

// Runs after the site has started and before the first test. It puts the test sources in the
// register (see test-sources.ts), which acceptance no longer has. It also puts a made-up
// article, a draft and an article for later in the database (see articles.ts), and makes the
// owner, the editor and the author with a session that the checks of the admin log in as (see
// admin.ts), and a made-up league table for
// /wedstrijden (see standings.ts), and made-up matches for the season before it (see
// earlier-season.ts), and a made-up squad of that season (see
// earlier-squad.ts), and our row in the table of the two seasons before that and of 1990/91
// (see final-places.ts), and a made-up table of a season with two points for a win (see
// all-time.ts), and a change of Wikipedia that is held back on one of them (see
// held-changes.ts), and made-up matches with hattricks (see hattricks.ts), and five older
// matches against Testdorp FC (see older-meetings.ts), with made-up scorers in some of the
// older seasons (see club-scorers.ts), and
// a list of stadiums and a list of names of its own for SV Proefdorp (see stadiums.ts and
// club-names.ts), and a made-up report that is still being filled in (see
// incomplete-report.ts), and a made-up match that is being played, with its report (see
// live-report.ts), and made-up persons without a line or a country (see persons.ts), and two
// made-up quizzes of the Fankwis (see fantest.ts), and a season of made-up line-ups (see
// season-line-ups.ts), and made-up matches against a club with many different scores (see
// long-score-list.ts).
// The homepage keeps its headlines and discussions in memory for five minutes, so nothing may
// ask for the homepage before this has run: the site is started with robots.txt as its address
// to wait for (see playwright.config.ts). The function it returns is the teardown.
export default async function globalSetup() {
  // First: the made-up headlines, discussions and episodes below sit on the test sources.
  await addTestSources()

  const removeHeadlines = await addHeadlines()
  const removeDiscussions = await addDiscussions()
  const removeEpisodes = await addEpisodes()
  const removeArticles = await addArticles()
  const removeAdmin = await addAdmin()
  const removeStandings = await addStandings()
  const removeEarlierSeason = await addEarlierSeason()
  const removeEarlierSquad = await addEarlierSquad()
  const removeFinalPlaces = await addFinalPlaces()
  const removeAllTime = await addAllTime()
  const removeHattricks = await addHattricks()
  const removeHeldChange = await addHeldChange()
  const removeOlderMeetings = await addOlderMeetings()
  const removeClubScorers = await addClubScorers()
  const removeLongScoreList = await addLongScoreList()
  const removeStadiums = await addStadiums()
  const removeClubNames = await addClubNames()
  const removeIncompleteReport = await addIncompleteReport()
  const removeLiveReport = await addLiveReport()
  const removePersons = await addPersons()
  const removeFantest = await addFantest()
  const removeSeasonLineUps = await addSeasonLineUps()

  return async () => {
    await removeSeasonLineUps()
    await removeLongScoreList()
    await removeFantest()
    await removePersons()
    await removeLiveReport()
    await removeIncompleteReport()
    await removeHeadlines()
    await removeDiscussions()
    await removeEpisodes()
    await removeArticles()
    await removeAdmin()
    await removeStandings()
    await removeClubNames()
    await removeStadiums()
    await removeClubScorers()
    await removeOlderMeetings()
    await removeHeldChange()
    await removeHattricks()
    await removeAllTime()
    await removeEarlierSquad()
    await removeFinalPlaces()
    await removeEarlierSeason()
  }
}

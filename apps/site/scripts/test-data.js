// Puts the made-up headlines, discussions, episodes and articles of the accessibility checks
// (e2e/*.ts) in the database of the .env in the root, so a build on your own computer shows a
// full homepage, /nieuws, /nieuws/podcasts, the matches of the season before this one and our
// place in the two seasons before that and in 1990/91 (the card Seizoen voor seizoen), a
// table of 1994/95 (/wedstrijden/historie/eredivisie) and a few hattricks of the nineties
// (/spelers/doelpunten/hattricks, and the wins of them on
// /spelers/doelpunten/matchwinnaars) for `pnpm screenshots`. Run it after
// `pnpm db:migrate` and `pnpm db:seed`, and before you start the site: the homepage keeps its
// headlines for five minutes. `--remove` takes them out again,
// the season before this one only while all its matches are made up, and a list of stadiums
// and a list of names of its own for SV Proefdorp, and made-up persons without a line or a
// country for the work list of the admin, and made-up scorers in older seasons for
// /spelers/historie/clubtopscorers, and a season of made-up line-ups for the card "Wie stond
// waar?" (/spelers/speeltijd/2009-10). The season before this one also gets a made-up
// squad, for the card Mutaties on /spelers; `--remove` takes out all
// players of that season when the made-up players who left are among them. The database holds
// nothing else of them: it is the one you develop with.
//
//   pnpm --filter site test-data
//   pnpm --filter site test-data --remove
import { addAllTime } from '../e2e/all-time.ts'
import { addArticles } from '../e2e/articles.ts'
import { addClubNames } from '../e2e/club-names.ts'
import { addClubScorers } from '../e2e/club-scorers.ts'
import { addDiscussions } from '../e2e/discussions.ts'
import { addEarlierSeason } from '../e2e/earlier-season.ts'
import { addEarlierSquad } from '../e2e/earlier-squad.ts'
import { addEpisodes } from '../e2e/episodes.ts'
import { addFinalPlaces } from '../e2e/final-places.ts'
import { addHattricks } from '../e2e/hattricks.ts'
import { addHeadlines } from '../e2e/headlines.ts'
import { addHeldChange } from '../e2e/held-changes.ts'
import { addOlderMeetings } from '../e2e/older-meetings.ts'
import { addPersons } from '../e2e/persons.ts'
import { addSeasonLineUps } from '../e2e/season-line-ups.ts'
import { addStadiums } from '../e2e/stadiums.ts'

const remove = process.argv.includes('--remove')

// Each function puts its rows in and returns the function that takes them out. The rows of a
// run that was stopped halfway are taken out first, so running it twice never doubles them.
for (const add of [
  addHeadlines,
  addDiscussions,
  addEpisodes,
  addArticles,
  addEarlierSeason,
  addEarlierSquad,
  addFinalPlaces,
  addAllTime,
  addHattricks,
  addHeldChange,
  addOlderMeetings,
  addClubScorers,
  addStadiums,
  addClubNames,
  addPersons,
  addSeasonLineUps,
]) {
  const removeAgain = await add()

  if (remove) {
    await removeAgain()
  }
}

console.log(remove ? 'Took the made-up data out of the database.' : 'Put the made-up data in the database.')

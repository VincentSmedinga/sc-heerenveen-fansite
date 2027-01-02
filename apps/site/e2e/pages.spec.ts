import { expect, test } from '@playwright/test'

import { adminAccountId, adminCookie, doubtfulMailId, type E2eRole, madeUpSupporterId } from './admin'
import { articleIdOf, testArticles } from './articles'
import { checkFocus } from './check-focus'
import { checkPage } from './check-page'
import { clubPair } from './club-pair'
import { earlierSeasonSlug } from './earlier-season'
import { editorsQuizId } from './fantest'
import { heldMatchId, statSeasonSlug } from './held-changes'
import { holdScripts } from './held-scripts'
import { hydrated } from './hydrated'
import { incompleteRecordPath } from './incomplete-record'
import { liveRecordMatchId, liveRecordPath } from './live-record'
import {
  cupRecordMatchId,
  cupRecordPath,
  matchId,
  playedMatchId,
  previewPath,
  quotedMatchId,
  quotedRecordPath,
  recordPath,
} from './matches'
import { mergePair, playerPages } from './persons'
import { squadPlayerId } from './players'
import { refereePair } from './referee-pair'
import { lineUpSeasonSlug } from './season-line-ups'
import { staffMemberId } from './staff'

// Every page of the site, one line each, and the status code it must answer. A new page is one
// line here. An address that doesn't exist is the page "niet gevonden"; the status code also
// keeps a typo in a path from testing that page by mistake. A page with `admin` is a page of
// the admin, checked as the owner, the editor or the author that the global setup logs in (see
// admin.ts). `{account}` stands for the number of the account of the editor.
// `{draft}` and `{published}` in a path stand for the number of the made-up draft and the
// made-up published article, and `{match}` for the first made-up match of this season that
// is still to be played, which the database gives, and `{held}` for the match of the season
// before it that has a made-up change of Wikipedia that is held back (see held-changes.ts), and
// `{record}` for the page of the made-up match that has a record, and `{cupRecord}` for the one
// with extra time and a shoot-out (see matches.ts), and `{cupMatch}` for the number of that
// match, for the screen of its record in the admin, and `{incompleteRecord}` for the page of
// the record that is still being filled in (see incomplete-record.ts), and `{liveRecord}` and
// `{liveMatch}` for the page and the number of the made-up match that is being played (see
// live-record.ts), and `{preview}` for the page of the made-up match that has not begun and has
// no record, the Voorbeschouwing (see matches.ts), and `{quotedMatch}` for the number of the
// made-up match that has a link to a forum thread and two made-up quotes (see matches.ts), and
// `{quotedRecord}` for the page of that match.
const pages: { admin?: E2eRole; path: string; status: number }[] = [
  { path: '/', status: 200 },
  // The news archive: all sources, one source, more sources, the second page (the made-up
  // headlines fill more than one page), and the addresses that say "niet gevonden": an unknown
  // source, a source given twice and a page that is wrong.
  { path: '/nieuws', status: 200 },
  { path: '/nieuws?bron=testkrant', status: 200 },
  { path: '/nieuws?bron=testkrant&bron=proefnieuws', status: 200 },
  { path: '/nieuws?bron=proefnieuws&bron=testkrant&bron=voorbeeldkrant', status: 200 },
  { path: '/nieuws?bron=testkrant&bron=testkrant', status: 404 },
  { path: '/nieuws?bron=testkrant&bron=bestaat-niet', status: 404 },
  { path: '/nieuws?pagina=2', status: 200 },
  { path: '/nieuws?bron=testkrant&pagina=99999', status: 404 },
  { path: '/nieuws?bron=bestaat-niet', status: 404 },
  { path: '/nieuws?pagina=99999', status: 404 },
  { path: '/nieuws?pagina=0', status: 404 },
  { path: '/wedstrijden', status: 200 },
  // The card Stand over the latest five matches, and the value that falls back to the whole
  // season.
  { path: '/wedstrijden?stand=laatste-5', status: 200 },
  { path: '/wedstrijden?stand=onzin', status: 200 },
  // The matches of an earlier season (made up, see earlier-season.ts), the route behind the
  // season picker, which sends the visitor on, and the addresses that say "niet gevonden": a
  // season in the future and an address that is no season. The route and the address of the
  // current season end on /wedstrijden, which answers 200.
  { path: `/wedstrijden/${earlierSeasonSlug()}`, status: 200 },
  { path: `/wedstrijden/${earlierSeasonSlug()}?stand=laatste-5`, status: 200 },
  { path: `/wedstrijden/kies?seizoen=${earlierSeasonSlug()}`, status: 200 },
  { path: '/wedstrijden/kies?seizoen=onzin', status: 200 },
  { path: '/wedstrijden/kies', status: 200 },
  // The made-up matches of the old fansite (see madeUpOldMatches in the seed): a season in the
  // Eerste divisie, one with the Intertoto Cup and one with the UEFA Cup, so the pages with the
  // new competitions, the day without a time and the credit of the archive are checked.
  { path: '/wedstrijden/1992-93', status: 200 },
  { path: '/wedstrijden/1996-97', status: 200 },
  { path: '/wedstrijden/2004-05', status: 200 },
  { path: '/wedstrijden/2099-00', status: 404 },
  { path: '/wedstrijden/onzin', status: 404 },
  // The page of a match: the made-up match with a record that is klaar, the made-up cup match
  // with extra time and a shoot-out (#844), and the addresses that say "niet gevonden": another
  // day, a part that is no match, and a season without matches.
  { path: '{record}', status: 200 },
  // A made-up match of the old fansite that was played and has no record: the small page with
  // the score (#2744).
  { path: '/wedstrijden/1992-93/1992-11-21-oudstad-fc', status: 200 },
  // All stories of fans at that match (#2232), here without any.
  { path: '{record}/tribune', status: 200 },
  { path: '{cupRecord}', status: 200 },
  // The made-up match with a record and two quotes of forum members: the card "Wat fans
  // ervan vonden" with the cards of the fans (#2188).
  { path: '{quotedRecord}', status: 200 },
  // The made-up record that is still being filled in: the page with the notice (#857).
  { path: '{incompleteRecord}', status: 200 },
  // The made-up match that is being played: the page with "Live" (#906).
  { path: '{liveRecord}', status: 200 },
  // The made-up match that has not begun and has no record: the Voorbeschouwing (#1316).
  { path: '{preview}', status: 200 },
  { path: `/wedstrijden/${earlierSeasonSlug()}/2000-01-01-testdorp-fc`, status: 404 },
  { path: '/wedstrijden/2026-27/onzin', status: 404 },
  { path: '/wedstrijden/2099-00/2099-01-01-testdorp-fc', status: 404 },
  { path: '/spelers/1992-93', status: 200 },
  // The theme page Resultaten (#1814): the current season, an earlier season, a season of the
  // old matches, all seasons, the route behind the season picker, the choice of competition and
  // the addresses that say "niet gevonden".
  { path: '/wedstrijden/resultaten', status: 200 },
  { path: `/wedstrijden/resultaten/${earlierSeasonSlug()}`, status: 200 },
  { path: '/wedstrijden/resultaten/1992-93', status: 200 },
  { path: '/wedstrijden/resultaten/alle', status: 200 },
  { path: '/wedstrijden/resultaten/alle?competitie=eredivisie', status: 200 },
  { path: '/wedstrijden/resultaten/alle/uitslagen', status: 200 },
  { path: '/wedstrijden/resultaten/alle/uitslagen?competitie=eredivisie', status: 200 },
  { path: '/wedstrijden/resultaten/alle/uitslagen?competitie=onzin', status: 404 },
  { path: '/wedstrijden/resultaten?competitie=eredivisie', status: 200 },
  { path: `/wedstrijden/resultaten/kies?seizoen=${earlierSeasonSlug()}&competitie=eredivisie`, status: 200 },
  { path: '/wedstrijden/resultaten/kies?seizoen=alle', status: 200 },
  { path: '/wedstrijden/resultaten/kies?seizoen=onzin', status: 200 },
  { path: '/wedstrijden/resultaten?competitie=onzin', status: 404 },
  { path: '/wedstrijden/resultaten/2099-00', status: 404 },
  { path: '/wedstrijden/resultaten/onzin', status: 404 },
  // The theme pages Doelpunten and Rondom (#1815), the same way. 1992-93 is a season of the old
  // matches, of which Rondom has little or nothing to show.
  ...['doelpunten', 'rondom'].flatMap((theme) => [
    { path: `/wedstrijden/${theme}`, status: 200 },
    { path: `/wedstrijden/${theme}/${earlierSeasonSlug()}`, status: 200 },
    { path: `/wedstrijden/${theme}/1992-93`, status: 200 },
    { path: `/wedstrijden/${theme}/alle`, status: 200 },
    { path: `/wedstrijden/${theme}/alle?competitie=eredivisie`, status: 200 },
    { path: `/wedstrijden/${theme}?competitie=eredivisie`, status: 200 },
    { path: `/wedstrijden/${theme}/kies?seizoen=${earlierSeasonSlug()}&competitie=eredivisie`, status: 200 },
    { path: `/wedstrijden/${theme}/kies?seizoen=alle`, status: 200 },
    { path: `/wedstrijden/${theme}/kies?seizoen=onzin`, status: 200 },
    { path: `/wedstrijden/${theme}?competitie=onzin`, status: 404 },
    { path: `/wedstrijden/${theme}/2099-00`, status: 404 },
    { path: `/wedstrijden/${theme}/onzin`, status: 404 },
  ]),
  // The theme page Verloop (#1816): the current season, an earlier season, which has the line
  // of our place, a season of the nineties, and the route behind the picker. It counts no "all
  // seasons" and has no choice of competition. A season without matches is no page.
  { path: '/wedstrijden/verloop', status: 200 },
  { path: `/wedstrijden/verloop/${earlierSeasonSlug()}`, status: 200 },
  { path: '/wedstrijden/verloop/1992-93', status: 200 },
  { path: `/wedstrijden/verloop/kies?seizoen=${earlierSeasonSlug()}`, status: 200 },
  { path: '/wedstrijden/verloop/kies?seizoen=onzin', status: 200 },
  { path: '/wedstrijden/verloop/2099-00', status: 404 },
  { path: '/wedstrijden/verloop/alle', status: 404 },
  // The theme page Records (#2702), with its switch. A choice it doesn't know is no page.
  { path: '/wedstrijden/records', status: 200 },
  { path: '/wedstrijden/records?competitie=eredivisie', status: 200 },
  { path: '/wedstrijden/records?competitie=onzin', status: 404 },
  // The theme page Historie (#1816), with its switch. A choice it doesn't know is no page.
  { path: '/wedstrijden/historie', status: 200 },
  { path: '/wedstrijden/historie?competitie=eredivisie', status: 200 },
  { path: '/wedstrijden/historie?competitie=onzin', status: 404 },
  { path: '/wedstrijden/historie/eredivisie', status: 200 },
  // The list page of every season (#2057), with its choice.
  { path: '/wedstrijden/historie/seizoenen', status: 200 },
  { path: '/wedstrijden/historie/seizoenen?competitie=eredivisie', status: 200 },
  { path: '/wedstrijden/historie/seizoenen?competitie=onzin', status: 404 },
  // The theme pages Beker and Europa (#1938). They have no choice, so they read no
  // `?competitie=`. The page Beker en Europa that they replaced is gone, without a redirect.
  { path: '/wedstrijden/beker', status: 200 },
  { path: '/wedstrijden/beker?competitie=onzin', status: 200 },
  // The page of a season of the cup (#2805): the made-up earlier season, the season with
  // line-ups and one of the old matches, the route behind the season picker, and the addresses
  // that say "niet gevonden".
  { path: `/wedstrijden/beker/${earlierSeasonSlug()}`, status: 200 },
  { path: `/wedstrijden/beker/${lineUpSeasonSlug}`, status: 200 },
  { path: '/wedstrijden/beker/1992-93', status: 200 },
  { path: `/wedstrijden/beker/kies?seizoen=${earlierSeasonSlug()}`, status: 200 },
  { path: '/wedstrijden/beker/2099-00', status: 404 },
  { path: '/wedstrijden/beker/onzin', status: 404 },
  { path: '/wedstrijden/europa', status: 200 },
  { path: '/wedstrijden/europa?competitie=onzin', status: 200 },
  // The page of a European season (#2806): a season of the made-up old matches of the UEFA Cup
  // and one of the Intertoto Cup, the made-up earlier season without Europe, the route behind
  // the season picker, and the addresses that say "niet gevonden".
  { path: '/wedstrijden/europa/2004-05', status: 200 },
  { path: '/wedstrijden/europa/1996-97', status: 200 },
  { path: `/wedstrijden/europa/${earlierSeasonSlug()}`, status: 200 },
  { path: '/wedstrijden/europa/kies?seizoen=2004-05', status: 200 },
  { path: '/wedstrijden/europa/2099-00', status: 404 },
  { path: '/wedstrijden/europa/onzin', status: 404 },
  { path: '/wedstrijden/beker-en-europa', status: 404 },
  // The old addresses of Cijfers are gone, without a redirect (#1208).
  { path: '/cijfers', status: 404 },
  { path: `/cijfers/${earlierSeasonSlug()}`, status: 404 },
  { path: '/cijfers/kies', status: 404 },
  // The page Spelers, an item of the main menu, with the same set of addresses.
  { path: '/spelers', status: 200 },
  { path: `/spelers/${earlierSeasonSlug()}`, status: 200 },
  { path: `/spelers/kies?seizoen=${earlierSeasonSlug()}`, status: 200 },
  { path: '/spelers/kies?seizoen=onzin', status: 200 },
  { path: '/spelers/kies', status: 200 },
  // The theme page Doelpunten of Spelers (#1886): the current season, an earlier season, a
  // season of the old matches (whose scorers we know in part), all seasons, the route behind
  // the season picker, the choice of competition and the addresses that say "niet gevonden".
  { path: '/spelers/records', status: 200 },
  { path: '/spelers/records?competitie=eredivisie', status: 200 },
  { path: '/spelers/records?competitie=onzin', status: 404 },
  { path: '/spelers/doelpunten', status: 200 },
  { path: `/spelers/doelpunten/${earlierSeasonSlug()}`, status: 200 },
  { path: '/spelers/doelpunten/1992-93', status: 200 },
  { path: '/spelers/doelpunten/alle', status: 200 },
  { path: '/spelers/doelpunten/alle?competitie=eredivisie', status: 200 },
  // The list pages of the referees in the Netherlands (#2244) and in Europa (#2243).
  { path: '/wedstrijden/rondom/scheidsrechters/nederland', status: 200 },
  { path: '/wedstrijden/rondom/scheidsrechters/europa', status: 200 },
  // The list page of the stadiums where we played without being at home (#2245).
  { path: '/wedstrijden/rondom/stadions', status: 200 },
  // The list page of every goal scorer (#2056), a list over all seasons, with its choice.
  { path: '/spelers/doelpunten/doelpuntenmakers', status: 200 },
  { path: '/spelers/doelpunten/doelpuntenmakers?competitie=eredivisie', status: 200 },
  { path: '/spelers/doelpunten/doelpuntenmakers?competitie=onzin', status: 404 },
  // The list page of every time a player scored twice or more (#2703), with a choice that may
  // have none: the made-up hattricks (e2e/hattricks.ts) are of the league and the cup.
  { path: '/spelers/doelpunten/meerdere-doelpunten', status: 200 },
  { path: '/spelers/doelpunten/meerdere-doelpunten?competitie=play-offs', status: 200 },
  { path: '/spelers/doelpunten/meerdere-doelpunten?competitie=onzin', status: 404 },
  // The address it had is gone, without a redirect.
  { path: '/spelers/doelpunten/hattricks', status: 404 },
  // The list pages of the penalty scorers and of the goals per country (#2646).
  { path: '/spelers/doelpunten/strafschoppen', status: 200 },
  { path: '/spelers/doelpunten/strafschoppen?competitie=onzin', status: 404 },
  { path: '/spelers/doelpunten/landen', status: 200 },
  { path: '/spelers/doelpunten/landen?competitie=onzin', status: 404 },
  // The list page of every match winner (#2060).
  { path: '/spelers/doelpunten/matchwinnaars', status: 200 },
  { path: '/spelers/doelpunten/matchwinnaars?competitie=eredivisie', status: 200 },
  { path: '/spelers/doelpunten/matchwinnaars?competitie=onzin', status: 404 },
  // The list of every referee is gone (#2244), without a redirect.
  { path: '/wedstrijden/rondom/scheidsrechters', status: 404 },
  // The addresses those four lists had before #2076 are gone, without a redirect.
  { path: '/wedstrijden/rondom/alle/scheidsrechters', status: 404 },
  { path: '/spelers/doelpunten/alle/doelpuntenmakers', status: 404 },
  { path: '/spelers/doelpunten/alle/hattricks', status: 404 },
  { path: '/spelers/doelpunten/alle/matchwinnaars', status: 404 },
  { path: '/spelers/doelpunten?competitie=eredivisie', status: 200 },
  { path: `/spelers/doelpunten/kies?seizoen=${earlierSeasonSlug()}&competitie=eredivisie`, status: 200 },
  { path: '/spelers/doelpunten/kies?seizoen=alle', status: 200 },
  { path: '/spelers/doelpunten/kies?seizoen=onzin', status: 200 },
  { path: '/spelers/doelpunten?competitie=onzin', status: 404 },
  { path: '/spelers/doelpunten/2099-00', status: 404 },
  { path: '/spelers/doelpunten/onzin', status: 404 },
  // The theme page Speeltijd of Spelers (#1888): the current season, which has a made-up match
  // record, an earlier season and a season of the old matches (both without a record in the
  // seed, so the sentence with two ways on), the route behind the season picker, the choice of
  // competition and the addresses that say "niet gevonden", `/alle` among them.
  { path: '/spelers/speeltijd', status: 200 },
  { path: `/spelers/speeltijd/${earlierSeasonSlug()}`, status: 200 },
  { path: '/spelers/speeltijd/1992-93', status: 200 },
  // The season of the made-up line-ups: the card "Basisspelers per positie" (#2074), and for
  // the cup, with one match, the card without a pitch.
  { path: `/spelers/speeltijd/${lineUpSeasonSlug}`, status: 200 },
  { path: `/spelers/speeltijd/${lineUpSeasonSlug}?competitie=beker`, status: 200 },
  { path: '/spelers/speeltijd?competitie=eredivisie', status: 200 },
  { path: `/spelers/speeltijd/kies?seizoen=${earlierSeasonSlug()}&competitie=eredivisie`, status: 200 },
  { path: '/spelers/speeltijd/kies?seizoen=alle', status: 200 },
  { path: '/spelers/speeltijd/alle', status: 404 },
  { path: '/spelers/speeltijd?competitie=onzin', status: 404 },
  { path: '/spelers/speeltijd/2099-00', status: 404 },
  { path: '/spelers/speeltijd/onzin', status: 404 },
  // All players, all figures (#2309), a child of Speeltijd: the current season, an earlier
  // season without a record (the notice), the season of the made-up line-ups, the start orders
  // of `?sorteer=`, the route behind its season picker and the addresses that say "niet
  // gevonden".
  { path: '/spelers/speeltijd/alle-spelers', status: 200 },
  { path: '/spelers/speeltijd/alle-spelers?sorteer=assists', status: 200 },
  { path: '/spelers/speeltijd/alle-spelers?competitie=eredivisie', status: 200 },
  { path: `/spelers/speeltijd/${earlierSeasonSlug()}/alle-spelers`, status: 200 },
  { path: `/spelers/speeltijd/${lineUpSeasonSlug}/alle-spelers`, status: 200 },
  { path: `/spelers/speeltijd/alle-spelers/kies?seizoen=${earlierSeasonSlug()}&competitie=eredivisie`, status: 200 },
  { path: '/spelers/speeltijd/alle-spelers?competitie=onzin', status: 404 },
  { path: '/spelers/speeltijd/2099-00/alle-spelers', status: 404 },
  { path: '/spelers/speeltijd/onzin/alle-spelers', status: 404 },
  // The theme page Selecties of Spelers (#1889): one address, without a season or a choice of
  // competition, so a `?competitie=` that is not known is not "niet gevonden" either.
  { path: '/spelers/selecties', status: 200 },
  { path: '/spelers/selecties?competitie=onzin', status: 200 },
  // The list page of the club top scorers (#2061), below Selecties and without a choice.
  { path: '/spelers/selecties/clubtopscorers', status: 200 },
  // The list page of the players by their seasons in the squad (#2646).
  { path: '/spelers/selecties/seizoenen', status: 200 },
  // The overview of all players, by name and by country (#1138).
  { path: '/spelers/overzicht', status: 200 },
  { path: '/spelers/overzicht/land', status: 200 },
  // The search for a player (#1130): no search, results, none, and a search outside the limits.
  { path: '/spelers/zoeken', status: 200 },
  { path: '/spelers/zoeken?q=proefman', status: 200 },
  { path: '/spelers/zoeken?q=bestaat+echt+niet', status: 200 },
  { path: '/spelers/zoeken?q=a', status: 200 },
  // The search for a match (#1150): the start, results, a page past the last, nothing found,
  // and values that do not exist.
  { path: '/wedstrijden/zoeken', status: 200 },
  { path: '/wedstrijden/zoeken?waar=uit&uitslag=gewonnen', status: 200 },
  // The referee of the search (#1227): one of the seed, and a name that does not occur.
  { path: '/wedstrijden/zoeken?scheidsrechter=Karin+Proefstad', status: 200 },
  { path: '/wedstrijden/zoeken?scheidsrechter=Bestaat+Niet', status: 200 },
  { path: '/wedstrijden/zoeken?competitie=europa&volgorde=oudste&pagina=9', status: 200 },
  { path: '/wedstrijden/zoeken?competitie=uefa-cup&competitie=intertoto-cup', status: 200 },
  {
    path: '/wedstrijden/zoeken?waar=thuis&uitslag=verloren&dag=vrijdag&doelpuntenmaker=bestaat+echt+niet',
    status: 200,
  },
  { path: '/wedstrijden/zoeken?doelpuntenmaker=a&tegen=onzin&van=1850/51&wij=1000', status: 200 },
  // The questions of the start page (#1151), a day and a month, and a date that doesn't exist.
  { path: '/wedstrijden/zoeken?clubs=ajax&clubs=psv&clubs=feyenoord', status: 200 },
  { path: '/wedstrijden/zoeken?doelpunten=7&volgorde=doelsaldo', status: 200 },
  { path: '/wedstrijden/zoeken?strafschoppen=ja', status: 200 },
  { path: '/wedstrijden/zoeken?maand=11&op=11', status: 200 },
  { path: '/wedstrijden/zoeken?maand=2&op=29', status: 200 },
  { path: '/wedstrijden/zoeken?maand=4&op=31&clubs=onzin&doelpunten=veel', status: 200 },
  { path: '/spelers/2099-00', status: 404 },
  { path: '/spelers/onzin', status: 404 },
  // The page of a made-up player and a person in no squad of ours (see persons.ts). An old
  // address of the player has a test of its own, below.
  { path: playerPages.player, status: 200 },
  { path: `${playerPages.player}?competitie=eredivisie`, status: 200 },
  { path: `${playerPages.player}?competitie=onzin`, status: 404 },
  // All stories of fans at that player and the form of a story at him (#2233), here without
  // any.
  { path: `${playerPages.player}/tribune`, status: 200 },
  { path: `/fans/fan-e-tribune${playerPages.player}`, status: 200 },
  { path: `${playerPages.opponent}/tribune`, status: 404 },
  { path: `/fans/fan-e-tribune${playerPages.opponent}`, status: 404 },
  { path: playerPages.opponent, status: 404 },
  // A made-up goalkeeper and a made-up forward, with the table Per seizoen (#1082).
  { path: playerPages.goalkeeper, status: 200 },
  { path: playerPages.forward, status: 200 },
  // The page with all goals of a player (#2525): only for a player with a known goal.
  { path: `${playerPages.forward}/doelpunten`, status: 200 },
  { path: `${playerPages.forward}/doelpunten?competitie=eredivisie`, status: 200 },
  { path: `${playerPages.goalkeeper}/doelpunten`, status: 404 },
  { path: `${playerPages.opponent}/doelpunten`, status: 404 },
  // The pages with his assists, cards and clean sheets (#2526): clean sheets only for a
  // goalkeeper or a defender.
  { path: `${playerPages.forward}/assists`, status: 200 },
  { path: `${playerPages.forward}/kaarten`, status: 200 },
  { path: `${playerPages.forward}/de-nul`, status: 404 },
  { path: `${playerPages.defender}/de-nul`, status: 200 },
  { path: `${playerPages.forward}/cijfers`, status: 200 },
  { path: `${playerPages.defender}/cijfers`, status: 404 },
  { path: `${playerPages.goalkeeper}/kaarten`, status: 404 },
  // The page Tegenstanders, a sub-page of Wedstrijden: the list, a club met in the league
  // (Testdorp FC), one with two names of its stadium (Voorbeeld United) and one met in the cup
  // only (FC Maquette, who is not in the list with the choice Eredivisie and has a sentence on
  // its page), the choice, and
  // the addresses that say "niet gevonden": a slug no club has, a choice that is not known, and
  // a path below a club.
  { path: '/tegenstanders', status: 200 },
  { path: '/tegenstanders?competitie=eredivisie', status: 200 },
  { path: '/tegenstanders?competitie=onzin', status: 404 },
  { path: '/tegenstanders/testdorp-fc', status: 200 },
  { path: '/tegenstanders/testdorp-fc?competitie=eredivisie', status: 200 },
  // The page with every player who scored against a club (#727): Testdorp FC has more than
  // five, with and without the choice, a club without the card (Voorbeeld United has four
  // matches) and an address that is not known.
  { path: '/tegenstanders/testdorp-fc/doelpuntenmakers', status: 200 },
  { path: '/tegenstanders/testdorp-fc/doelpuntenmakers?competitie=eredivisie', status: 200 },
  { path: '/tegenstanders/testdorp-fc/doelpuntenmakers?competitie=onzin', status: 404 },
  { path: '/tegenstanders/voorbeeld-united/doelpuntenmakers', status: 404 },
  { path: '/tegenstanders/bestaat-niet/doelpuntenmakers', status: 404 },
  { path: '/tegenstanders/reeksdorp-fc/uitslagen', status: 200 },
  { path: '/tegenstanders/reeksdorp-fc/uitslagen?competitie=beker', status: 200 },
  { path: '/tegenstanders/reeksdorp-fc/uitslagen?competitie=onzin', status: 404 },
  { path: '/tegenstanders/testdorp-fc/uitslagen', status: 404 },
  { path: '/tegenstanders/bestaat-niet/uitslagen', status: 404 },
  { path: '/tegenstanders/testdorp-fc?waar=thuis', status: 200 },
  { path: '/tegenstanders/testdorp-fc?competitie=eredivisie&waar=uit', status: 200 },
  { path: '/tegenstanders/testdorp-fc?waar=onzin', status: 200 },
  { path: '/tegenstanders/voorbeeld-united', status: 200 },
  { path: '/tegenstanders/fc-maquette', status: 200 },
  // Clubs that only the made-up old matches meet: the archive is the only source of their page.
  { path: '/tegenstanders/oudstad-fc', status: 200 },
  { path: '/tegenstanders/sv-archiefdorp', status: 200 },
  { path: '/tegenstanders/zomerstad-united', status: 200 },
  { path: '/tegenstanders/fc-maquette?competitie=eredivisie', status: 200 },
  // Clubs with matches still to come and none played: Nepstad Rangers (a weekend, no time yet),
  // Demo Boys (called off) and SV Proefdorp (a cup tie, so also with the choice Eredivisie).
  { path: '/tegenstanders/nepstad-rangers', status: 200 },
  { path: '/tegenstanders/demo-boys', status: 200 },
  { path: '/tegenstanders/sv-proefdorp', status: 200 },
  { path: '/tegenstanders/sv-proefdorp?competitie=eredivisie', status: 200 },
  { path: '/tegenstanders/testdorp-fc?competitie=onzin', status: 404 },
  { path: '/tegenstanders/bestaat-niet', status: 404 },
  { path: '/tegenstanders/testdorp-fc/extra', status: 404 },
  // The old addresses of Cijfers, when the page was still called Statistieken, are gone, with
  // no redirect (#771), and so are the ones under them that Spelers and Tegenstanders had
  // before (#769, #770).
  { path: '/statistieken', status: 404 },
  { path: `/statistieken/${earlierSeasonSlug()}`, status: 404 },
  { path: '/statistieken/kies', status: 404 },
  { path: '/statistieken/spelers', status: 404 },
  { path: '/statistieken/tegenstanders', status: 404 },
  { path: '/statistieken/tegenstanders/testdorp-fc', status: 404 },
  // /spelers has no choice of competition, so it ignores one.
  { path: '/spelers?competitie=onzin', status: 200 },
  // The podcasts: all, one (with the card about it), both (which is all), the second page, and
  // the addresses that say "niet gevonden": an unknown podcast, a podcast given twice and a
  // page that is wrong.
  { path: '/nieuws/podcasts', status: 200 },
  { path: '/nieuws/podcasts?podcast=testpodcast', status: 200 },
  { path: '/nieuws/podcasts?podcast=proefpodcast&podcast=testpodcast', status: 200 },
  { path: '/nieuws/podcasts?podcast=testpodcast&podcast=testpodcast', status: 404 },
  { path: '/nieuws/podcasts?podcast=testpodcast&podcast=bestaat-niet', status: 404 },
  { path: '/nieuws/podcasts?pagina=2', status: 200 },
  { path: '/nieuws/podcasts?podcast=testpodcast&pagina=2', status: 200 },
  { path: '/nieuws/podcasts?podcast=bestaat-niet', status: 404 },
  { path: '/nieuws/podcasts?pagina=99', status: 404 },
  { path: '/nieuws/podcasts?pagina=0', status: 404 },
  // The old addresses of the podcasts and the search are gone, without a redirect.
  { path: '/podcasts', status: 404 },
  { path: '/zoeken', status: 404 },
  // The search, without a search, with results (a headline, an episode and an article), with
  // more results than the first ten, without results, and with a search that is not allowed.
  { path: '/nieuws/zoeken', status: 200 },
  { path: '/nieuws/zoeken?q=heerenveen', status: 200 },
  { path: '/nieuws/zoeken?q=de', status: 200 },
  { path: '/nieuws/zoeken?q=de&aantal=15', status: 200 },
  { path: '/nieuws/zoeken?q=bestaat+echt+niet', status: 200 },
  { path: '/nieuws/zoeken?q=a', status: 200 },
  { path: '/bronnen', status: 200 },
  { path: '/over-ons', status: 200 },
  { path: '/contact', status: 200 },
  { path: '/contact/verstuurd', status: 200 },
  // Help mee (#2537): without a page, with one, and with an address that is none; and the
  // confirmation.
  { path: '/meehelpen', status: 200 },
  { path: '/meehelpen?pagina=%2Fwedstrijden%2Fbeker', status: 200 },
  { path: '/meehelpen?pagina=https%3A%2F%2Fexample.org', status: 200 },
  { path: '/meehelpen/verstuurd', status: 200 },
  { path: '/privacy', status: 200 },
  // The chapter Fans.
  { path: '/fans', status: 200 },
  // The rules of each game, public and the same for everybody.
  { path: '/fans/foarsizzing/spelregels', status: 200 },
  { path: '/fans/utblinker/spelregels', status: 200 },
  { path: '/fans/fjouwer/spelregels', status: 200 },
  { path: '/fans/fan-e-tribune/spelregels', status: 200 },
  // The page of Fan ’e tribune, with the made-up stories of the seed: the same for a visitor
  // with the way in, and with the stories of a fan in src/fans/tribune-chain.test.ts (#2275).
  { path: '/fans/fan-e-tribune', status: 200 },
  { path: '/toegankelijkheid', status: 200 },
  { path: '/updates', status: 200 },
  // Signing up and logging in as a supporter, with a name taken in the meantime, with a code
  // that doesn't work, and a link that doesn't. Mijn account, its pages to change the name and
  // the address, and the page of a blocked account without a session go to logging in;
  // fans-sign-up.spec.ts, fans-log-in.spec.ts and fans-my-account.spec.ts check them with an
  // account.
  // The game Fjouwer is open to a visitor, with the way in; fans-fjouwer.spec.ts checks the
  // form with an account.
  { path: '/fans/fjouwer', status: 200 },
  // The earlier matches of Fjouwer: a visitor gets the way in; fans-fjouwer.spec.ts checks the
  // page with an account.
  { path: '/fans/fjouwer/eerdere-wedstrijden', status: 200 },
  // The ranking of Fjouwer is public; without points it says so in one line.
  { path: '/fans/fjouwer/stand', status: 200 },
  // The game Foarsizzing is open to a visitor, with the way in; fans-prediction.spec.ts checks
  // the form with an account.
  { path: '/fans/foarsizzing', status: 200 },
  // The predictions of a supporter: without a session the page sends the visitor to log in.
  { path: '/fans/foarsizzing/je-voorspellingen', status: 200 },
  // The ranking is public; without predictions it says so in one line.
  { path: '/fans/foarsizzing/stand', status: 200 },
  { path: '/fans/foarsizzing/stand?wedstrijd=1', status: 200 },
  // The game Útblinker is open to a visitor, with the way in; fans-rating.spec.ts checks
  // the rest.
  { path: '/fans/utblinker', status: 200 },
  // The Útblinker of the year: a card with the running season, whatever the database holds.
  { path: '/fans/utblinker/van-het-jaar', status: 200 },
  // The Fankwis as a visitor sees it, with the quiz of the month (#1482) and the archive
  // (#1480), and its months: the made-up quizzes of June 2003 (with
  // the figures of then) and September 2003 (a question left out, too few visitors for the
  // figures), a month without a quiz, and an address that is no month. fantest.spec.ts plays
  // one.
  { path: '/fans/fankwis', status: 200 },
  { path: '/fans/fankwis/2003-06', status: 200 },
  { path: '/fans/fankwis/2003-09', status: 200 },
  { path: '/fans/fankwis/2003-07', status: 404 },
  // The old addresses of the parts of Fans are gone, and nothing forwards from them (#2303).
  { path: '/fans/prognose', status: 404 },
  { path: '/fans/uitblinker', status: 404 },
  { path: '/fans/fantest', status: 404 },
  { path: '/fans/tribune', status: 404 },
  // A month of the editors that is over (#1484): its result with five who took part and with
  // fewer, and the quiz to play.
  { path: '/fans/fankwis/2025-03', status: 200 },
  { path: '/fans/fankwis/2025-01', status: 200 },
  { path: '/fans/fankwis/2025-03?spelen=1', status: 200 },
  { path: '/fans/fankwis/onzin', status: 404 },
  // The page of the link in a reminder: without a good code it says the link does not work.
  { path: '/fans/herinnering/uitzetten', status: 200 },
  { path: '/fans/herinnering/uitzetten?klaar=1', status: 200 },
  { path: '/fans/aanmelden', status: 200 },
  { path: '/fans/aanmelden?fout=naam-bezet', status: 200 },
  { path: '/fans/aanmelden/verstuurd?ref=onbekend', status: 200 },
  { path: '/fans/aanmelden/verstuurd?ref=onbekend&fout=code', status: 200 },
  { path: '/fans/aanmelden/verstuurd?ref=onbekend&melding=wacht', status: 200 },
  { path: '/fans/aanmelden/bevestigen?token=onbekend', status: 200 },
  { path: '/fans/inloggen', status: 200 },
  { path: '/fans/inloggen?terug=%2Ffans%2Fmijn-account', status: 200 },
  { path: '/fans/inloggen/verstuurd?ref=onbekend', status: 200 },
  { path: '/fans/inloggen/verstuurd?ref=onbekend&fout=code', status: 200 },
  { path: '/fans/inloggen/bevestigen?token=onbekend', status: 200 },
  { path: '/fans/mijn-account', status: 200 },
  { path: '/fans/mijn-account/schermnaam', status: 200 },
  { path: '/fans/mijn-account/e-mailadres', status: 200 },
  { path: '/fans/mijn-account/e-mailadres/verstuurd?ref=onbekend', status: 200 },
  { path: '/fans/mijn-account/e-mailadres/bevestigen?token=onbekend', status: 200 },
  { path: '/fans/mijn-account/gegevens', status: 200 },
  { path: '/fans/mijn-account/opheffen', status: 200 },
  { path: '/fans/mijn-account/opheffen/zeker', status: 200 },
  { path: '/fans/mijn-account/opgeheven', status: 200 },
  { path: '/fans/geblokkeerd', status: 200 },
  // The story of a fan at a match (#2230), as a visitor sees it: the match and the card to log
  // in. A match that does not exist is "niet gevonden".
  { path: '/fans/fan-e-tribune{record}', status: 200 },
  // A match that has not begun takes no story yet.
  { path: '/fans/fan-e-tribune{preview}', status: 404 },
  { path: '/fans/fan-e-tribune/wedstrijden/2099-00/2099-01-01-testdorp-fc', status: 404 },
  // The way in to the admin. The admin itself is no page for a visitor without a session: it
  // goes to the login page.
  { path: '/beheer/inloggen', status: 200 },
  { path: '/beheer/inloggen?fout=ongeldig', status: 200 },
  { path: '/beheer/inloggen?fout=link', status: 200 },
  { path: '/beheer/inloggen/verstuurd', status: 200 },
  { path: '/beheer/inloggen/bevestigen?token=onbekend', status: 200 },
  // The admin, as an editor who is logged in: the start page, the list of items in both
  // groups (the group that is not on the site with and without the box for what editors hid),
  // a search with a result and without one. An author has the start page, and gets "niet
  // gevonden" for the items.
  { admin: 'author', path: '/beheer', status: 200 },
  { admin: 'author', path: '/beheer/berichten', status: 404 },
  { admin: 'editor', path: '/beheer/berichten', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?q=Verzonnen', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?q=bestaat+niet', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?toon=niet-op-de-site', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?toon=niet-op-de-site&redactie=1', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?toon=niet-op-de-site&q=Verzonnen', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?fout=weg', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?pagina=2', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?pagina=abc', status: 200 },
  { admin: 'editor', path: '/beheer/berichten?fout=reden-anders&keuze=anders', status: 200 },
  { admin: 'editor', path: '/beheer', status: 200 },
  // The page of a mail about doubtful items (issue 2091); `{mail}` is the made-up one.
  { admin: 'editor', path: '/beheer/berichten/mail/{mail}', status: 200 },
  { admin: 'editor', path: '/beheer/berichten/mail/{mail}?fout=weg', status: 200 },
  { admin: 'editor', path: '/beheer/berichten/mail/999999', status: 404 },
  { admin: 'author', path: '/beheer/berichten/mail/{mail}', status: 404 },
  // The articles: the list, the form for a new one, the form of a draft and of an article that
  // is published (with its versions), the notice after an action, and the preview of both. A
  // number that is no article gets "niet gevonden", and so does an author for an article that
  // is not his.
  { admin: 'editor', path: '/beheer/artikelen', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen?fout=weg', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/nieuw', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/{draft}', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/{draft}?gedaan=ongewijzigd', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/{published}', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/{draft}/voorbeeld', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/{published}/voorbeeld', status: 200 },
  // The versions: the published article has three, the newest equal to the article. A draft
  // made without the admin has none, and a number the article never had is "niet gevonden".
  { admin: 'editor', path: '/beheer/artikelen/{published}/versies/1', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/{published}/versies/2', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/{published}/versies/3', status: 200 },
  { admin: 'editor', path: '/beheer/artikelen/{published}/versies/4', status: 404 },
  { admin: 'editor', path: '/beheer/artikelen/{draft}/versies/1', status: 404 },
  { admin: 'editor', path: '/beheer/artikelen/999999', status: 404 },
  { admin: 'author', path: '/beheer/artikelen', status: 200 },
  { admin: 'author', path: '/beheer/artikelen/nieuw', status: 200 },
  { admin: 'author', path: '/beheer/artikelen/{published}', status: 404 },
  { admin: 'author', path: '/beheer/artikelen/{published}/voorbeeld', status: 404 },
  { admin: 'author', path: '/beheer/artikelen/{published}/versies/1', status: 404 },
  // The quizzes of the editors are for every role (issue 1481): the list, the form for a new
  // one, the form of a published quiz and its preview. `{quiz}` is the made-up one (see
  // fantest.ts). The public page of its month says "niet gevonden".
  { admin: 'author', path: '/beheer/fantest', status: 200 },
  { admin: 'editor', path: '/beheer/fantest?fout=weg', status: 200 },
  { admin: 'editor', path: '/beheer/fantest/nieuw', status: 200 },
  { admin: 'author', path: '/beheer/fantest/{quiz}', status: 200 },
  { admin: 'editor', path: '/beheer/fantest/{quiz}?gedaan=gepubliceerd', status: 200 },
  { admin: 'editor', path: '/beheer/fantest/{quiz}/voorbeeld', status: 200 },
  { admin: 'editor', path: '/beheer/fantest/999999', status: 404 },
  { path: '/fans/fankwis/2099-01', status: 404 },
  // The supporters are for the owner and the editors (issue 1458); an author gets 404.
  { admin: 'owner', path: '/beheer/supporters', status: 200 },
  { admin: 'owner', path: '/beheer/supporters?zoek=proef', status: 200 },
  { admin: 'owner', path: '/beheer/supporters?fout=weg', status: 200 },
  { admin: 'owner', path: '/beheer/supporters/{supporter}', status: 200 },
  { admin: 'owner', path: '/beheer/supporters/{supporter}?gedaan=naam', status: 200 },
  { admin: 'owner', path: '/beheer/supporters/999999', status: 404 },
  { admin: 'owner', path: '/beheer/supporters/adressen', status: 200 },
  { admin: 'editor', path: '/beheer/supporters/adressen', status: 404 },
  { admin: 'author', path: '/beheer/supporters/adressen', status: 404 },
  { admin: 'editor', path: '/beheer/supporters', status: 200 },
  { admin: 'editor', path: '/beheer/supporters/{supporter}', status: 200 },
  { admin: 'author', path: '/beheer/supporters', status: 404 },
  { admin: 'author', path: '/beheer/supporters/{supporter}', status: 404 },
  // The stories of fans (issue 2231) are for the owner and the editors.
  { admin: 'owner', path: '/beheer/tribune', status: 200 },
  { admin: 'editor', path: '/beheer/tribune?toon=op-de-site', status: 200 },
  { admin: 'editor', path: '/beheer/tribune?toon=niet-geplaatst&melding=weg', status: 200 },
  { admin: 'author', path: '/beheer/tribune', status: 404 },
  // The messages of visitors (issue 2579) are for the owner and the editors, with the made-up
  // ones of admin.ts.
  { admin: 'owner', path: '/beheer/lezerspost', status: 200 },
  { admin: 'editor', path: '/beheer/lezerspost?melding=opgeslagen&bericht=1&keer=1', status: 200 },
  { admin: 'author', path: '/beheer/lezerspost', status: 404 },
  // The accounts are for the owner (issue 1156): the list, the form for a new one and the form
  // of an account. An editor and an author get "niet gevonden". Mijn account is for every role.
  { admin: 'owner', path: '/beheer/accounts', status: 200 },
  { admin: 'owner', path: '/beheer/accounts?fout=weg', status: 200 },
  { admin: 'owner', path: '/beheer/accounts/nieuw', status: 200 },
  { admin: 'owner', path: '/beheer/accounts/{account}', status: 200 },
  { admin: 'owner', path: '/beheer/accounts/{account}?gedaan=opgeslagen', status: 200 },
  { admin: 'owner', path: '/beheer/accounts/999999', status: 404 },
  { admin: 'editor', path: '/beheer/accounts', status: 404 },
  { admin: 'editor', path: '/beheer/accounts/{account}', status: 404 },
  { admin: 'author', path: '/beheer/accounts', status: 404 },
  { admin: 'author', path: '/beheer/accounts/nieuw', status: 404 },
  { admin: 'owner', path: '/beheer/mijn-account', status: 200 },
  { admin: 'owner', path: '/beheer/mijn-account?gedaan=opgeslagen', status: 200 },
  { admin: 'editor', path: '/beheer/mijn-account', status: 200 },
  { admin: 'author', path: '/beheer/mijn-account', status: 200 },
  { admin: 'owner', path: '/beheer', status: 200 },
  // The numbers of the visit are for an editor. An author gets "niet gevonden".
  // The matches are for an editor: the list, the notice for a match that is gone, the form of
  // a match with and without a notice, and the addresses that say "niet gevonden".
  { admin: 'editor', path: '/beheer/wedstrijden/nieuw', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden', status: 200 },
  // An old address with the filter that is gone shows the list.
  { admin: 'editor', path: '/beheer/wedstrijden?tonen=aangepast', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden?fout=weg', status: 200 },
  // A change of Wikipedia that is held back: in the group Te doen of an earlier season, and
  // the card on the match, with the form that decides it.
  { admin: 'editor', path: `/beheer/wedstrijden?seizoen=${earlierSeasonSlug()}`, status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden?gedaan=verwijderd', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{held}', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{held}?gedaan=wijziging-afgewezen', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{match}', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{match}?gedaan=ongewijzigd', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/999999', status: 404 },
  // A part of the form of a match on its own (#1162), and the changes that wait on their own.
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/uitslag', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/details', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/doelpunten?gedaan=opgeslagen', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{held}/wijzigingen', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/iets', status: 404 },
  // The record of a match: a played match has one, and the notice after an action. A match that
  // was not played or does not exist says "niet gevonden".
  { admin: 'editor', path: '/beheer/wedstrijden/{played}', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/gegevens', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/gegevens?gedaan=opgeslagen', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/gegevens/voorbeeld', status: 200 },
  // The screen with the opponent's players of the record and their persons (#2356).
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/tegenstander', status: 200 },
  { admin: 'author', path: '/beheer/wedstrijden/{played}/tegenstander', status: 404 },
  // The cup tie with a shoot-out has the lists of the kicks, and the series in the preview.
  { admin: 'editor', path: '/beheer/wedstrijden/{cupMatch}/gegevens', status: 200 },
  // The match that is being played: its record with the link "Wedstrijd afgelopen", and the
  // confirmation with the stand.
  { admin: 'editor', path: '/beheer/wedstrijden/{liveMatch}/gegevens', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{liveMatch}/gegevens/afgelopen', status: 200 },
  { admin: 'author', path: '/beheer/wedstrijden/{liveMatch}/gegevens/afgelopen', status: 404 },
  // The quick screen that keeps a record up to date during the match (#907).
  { admin: 'editor', path: '/beheer/wedstrijden/{liveMatch}/gegevens/live', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/gegevens/live', status: 200 },
  { admin: 'author', path: '/beheer/wedstrijden/{liveMatch}/gegevens/live', status: 404 },
  { admin: 'editor', path: '/beheer/wedstrijden/{match}/gegevens/live', status: 404 },
  // The screen that reads a pasted text into the form of the record.
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/gegevens/plakken', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{match}/gegevens/plakken', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden/{played}/gegevens/plakken', status: 404 },
  // The quotes of forum members at a match (#2187): a match without quotes, and
  // `{quotedMatch}`, the match of the seed that has a link to a thread and two made-up quotes.
  // A match that doesn't exist says "niet gevonden", and so does an author.
  { admin: 'editor', path: '/beheer/wedstrijden/{match}/citaten', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{quotedMatch}/citaten', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{match}/citaten?gedaan=toegevoegd', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/{played}/citaten?gedaan=draad-opgeslagen', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/999999/citaten', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden/{match}/citaten', status: 404 },
  { admin: 'editor', path: '/beheer/wedstrijden/{match}/gegevens', status: 404 },
  { admin: 'editor', path: '/beheer/wedstrijden/999999/gegevens', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden/{played}/gegevens', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden/{played}/gegevens/voorbeeld', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden', status: 404 },
  // The players of a season (#1020): the list with its notices, the form that adds one with the
  // search for a person we know, and the form of a player of the made-up squad (`{player}`).
  { admin: 'editor', path: '/beheer/spelers', status: 200 },
  { admin: 'editor', path: `/beheer/spelers?seizoen=${earlierSeasonSlug()}`, status: 200 },
  { admin: 'editor', path: '/beheer/spelers?gedaan=toegevoegd', status: 200 },
  { admin: 'editor', path: '/beheer/spelers?fout=weg', status: 200 },
  { admin: 'editor', path: `/beheer/spelers/nieuw?seizoen=${statSeasonSlug()}`, status: 200 },
  { admin: 'editor', path: `/beheer/spelers/nieuw?seizoen=${statSeasonSlug()}&q=e`, status: 200 },
  { admin: 'editor', path: `/beheer/spelers/nieuw?seizoen=${statSeasonSlug()}&q=bestaat+niet`, status: 200 },
  { admin: 'editor', path: '/beheer/spelers/{player}', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/{player}?gedaan=opgeslagen', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/999999', status: 404 },
  // "Dezelfde persoon als" on the form of a player, and the page that merges two persons
  // (issue 977): two made-up persons, one person twice, and an address without persons.
  { admin: 'editor', path: '/beheer/spelers/{player}?zoek=verzonnen', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/samenvoegen?persoon={person}&met={otherPerson}', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/samenvoegen?persoon={person}&met={person}', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/samenvoegen', status: 200 },
  // The staff of a season (issue 3050) with a made-up member (`{staffMember}`, see staff.ts),
  // and the form that changes that member.
  { admin: 'editor', path: '/beheer/spelers/staf?lid={staffMember}', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/staf/{staffMember}', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/staf/999999', status: 404 },
  { admin: 'author', path: '/beheer/spelers/staf', status: 404 },
  { admin: 'author', path: '/beheer/spelers/samenvoegen', status: 404 },
  { admin: 'author', path: '/beheer/spelers', status: 404 },
  { admin: 'author', path: `/beheer/spelers/nieuw?seizoen=${statSeasonSlug()}`, status: 404 },
  { admin: 'author', path: '/beheer/spelers/{player}', status: 404 },
  // The form of a person in parts (issue 1164): the whole form, each part, a notice, and an
  // unknown part, a name of an object and an unknown person.
  { admin: 'editor', path: '/beheer/personen/{person}', status: 200 },
  { admin: 'editor', path: '/beheer/personen/{person}?gedaan=opgeslagen', status: 200 },
  { admin: 'editor', path: '/beheer/personen/{person}/naam', status: 200 },
  { admin: 'editor', path: '/beheer/personen/{person}/leven', status: 200 },
  { admin: 'editor', path: '/beheer/personen/{person}/land', status: 200 },
  { admin: 'editor', path: '/beheer/personen/{person}/linie', status: 200 },
  { admin: 'editor', path: '/beheer/personen/{person}/geboorte', status: 404 },
  { admin: 'editor', path: '/beheer/personen/{person}/constructor', status: 404 },
  { admin: 'editor', path: '/beheer/personen/999999', status: 404 },
  { admin: 'author', path: '/beheer/personen/{person}', status: 404 },
  // The stadiums: the list of the stadiums and the form of a new one, the list of the clubs
  // with its filter and search, a club with a list of its own and a note (made up, see
  // stadiums.ts), a club without one, and a club that is no club.
  { admin: 'editor', path: '/beheer/stadions', status: 200 },
  { admin: 'editor', path: '/beheer/stadions?fout=weg', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/stadion/nieuw', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/stadion/999999', status: 404 },
  { admin: 'editor', path: '/beheer/stadions/clubs', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/clubs?tonen=thuisvelden', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/clubs?q=proef', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/clubs?fout=weg', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/sv-proefdorp', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/sv-proefdorp?gedaan=opgeslagen', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/voorbeeld-united', status: 200 },
  { admin: 'editor', path: '/beheer/stadions/bestaat-niet', status: 404 },
  { admin: 'editor', path: '/beheer/stadions/kwaliteit', status: 200 },
  { admin: 'author', path: '/beheer/stadions', status: 404 },
  { admin: 'author', path: '/beheer/stadions/kwaliteit', status: 404 },
  { admin: 'author', path: '/beheer/stadions/stadion/nieuw', status: 404 },
  { admin: 'author', path: '/beheer/stadions/sv-proefdorp', status: 404 },
  // The names of the clubs: the same pages as the stadiums, with a club that has a list of
  // names of its own and a note (made up, see club-names.ts).
  { admin: 'editor', path: '/beheer/clubs', status: 200 },
  { admin: 'editor', path: '/beheer/clubs?tonen=eigen-lijst', status: 200 },
  { admin: 'editor', path: '/beheer/clubs?q=proef', status: 200 },
  { admin: 'editor', path: '/beheer/clubs?fout=weg', status: 200 },
  { admin: 'editor', path: '/beheer/clubs/sv-proefdorp', status: 200 },
  { admin: 'editor', path: '/beheer/clubs/sv-proefdorp?gedaan=opgeslagen', status: 200 },
  { admin: 'editor', path: '/beheer/clubs/sv-proefdorp?gedaan=samengevoegd', status: 200 },
  // The page that merges two clubs (#1345): two made-up clubs, one club twice, and no clubs.
  { admin: 'editor', path: '/beheer/clubs/samenvoegen?club={club}&met={otherClub}', status: 200 },
  { admin: 'editor', path: '/beheer/clubs/samenvoegen?club={club}&met={club}', status: 200 },
  { admin: 'editor', path: '/beheer/clubs/samenvoegen', status: 200 },
  { admin: 'author', path: '/beheer/clubs/samenvoegen', status: 404 },
  { admin: 'editor', path: '/beheer/clubs/voorbeeld-united', status: 200 },
  { admin: 'editor', path: '/beheer/clubs/bestaat-niet', status: 404 },
  { admin: 'author', path: '/beheer/clubs', status: 404 },
  { admin: 'author', path: '/beheer/clubs/sv-proefdorp', status: 404 },
  // The referees (#2242): the list with its filter and search, the form of a made-up referee,
  // and the page that merges two of them.
  { admin: 'editor', path: '/beheer/scheidsrechters', status: 200 },
  { admin: 'editor', path: '/beheer/scheidsrechters?tonen=zonder-land&q=voorbeeld', status: 200 },
  { admin: 'editor', path: '/beheer/scheidsrechters?fout=weg', status: 200 },
  { admin: 'editor', path: '/beheer/scheidsrechters/{referee}', status: 200 },
  { admin: 'editor', path: '/beheer/scheidsrechters/999999', status: 404 },
  {
    admin: 'editor',
    path: '/beheer/scheidsrechters/samenvoegen?scheidsrechter={referee}&met={otherReferee}',
    status: 200,
  },
  { admin: 'editor', path: '/beheer/scheidsrechters/samenvoegen', status: 200 },
  { admin: 'author', path: '/beheer/scheidsrechters', status: 404 },
  { admin: 'author', path: '/beheer/scheidsrechters/{referee}', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden/{match}', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden/{held}', status: 404 },
  // The quality of the data (#1163): the table of the seasons, the table of a season with a gap
  // (the made-up change that waits, see held-changes.ts), one column of it, an old work list
  // that forwards to its column, a season without matches, and seasons it does not know.
  // Voetbal › Gegevens (issue 3061), and the columns of a season it links to.
  { admin: 'editor', path: '/beheer/gegevens', status: 200 },
  { admin: 'author', path: '/beheer/gegevens', status: 404 },
  { admin: 'owner', path: '/beheer/stand', status: 200 },
  { admin: 'editor', path: '/beheer/stand', status: 404 },
  { admin: 'author', path: '/beheer/stand', status: 404 },
  { admin: 'owner', path: '/beheer/bezoek', status: 200 },
  { admin: 'editor', path: '/beheer/bezoek', status: 404 },
  { admin: 'author', path: '/beheer/bezoek', status: 404 },
  { admin: 'owner', path: '/beheer/thema', status: 200 },
  { admin: 'editor', path: '/beheer/thema', status: 404 },
  { admin: 'author', path: '/beheer/thema', status: 404 },
  { admin: 'editor', path: `/beheer/wedstrijden/kwaliteit/${earlierSeasonSlug()}?kolom=kaarten`, status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/kwaliteit', status: 200 },
  { admin: 'editor', path: `/beheer/wedstrijden/kwaliteit/${earlierSeasonSlug()}`, status: 200 },
  { admin: 'editor', path: `/beheer/wedstrijden/kwaliteit/${earlierSeasonSlug()}?kolom=wacht`, status: 200 },
  // The old work lists no longer forward to a column of the table (#1304).
  { admin: 'editor', path: `/beheer/wedstrijden/kwaliteit/${earlierSeasonSlug()}/wachtende-wijzigingen`, status: 404 },
  { admin: 'editor', path: '/beheer/wedstrijden/kwaliteit/1990-91', status: 200 },
  { admin: 'editor', path: '/beheer/wedstrijden/kwaliteit/1989-90', status: 404 },
  { admin: 'editor', path: '/beheer/wedstrijden/kwaliteit/formaties', status: 200 },
  { admin: 'author', path: '/beheer/wedstrijden/kwaliteit', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden/kwaliteit/1990-91', status: 404 },
  { admin: 'author', path: '/beheer/wedstrijden/kwaliteit/formaties', status: 404 },
  // The persons without a line or a country (made up, see persons.ts): both lists, a part
  // that does not exist, which shows the last one, and a list that is no list, which is the
  // first. These pages are under Spelers since #1305.
  // The table of the persons (issue 1165): the overview, a letter, a letter with a column, a
  // letter without persons and an address that is no letter, the quick list of the line and
  // the country at `snel`, and the page with the names.
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/schrijfwijzen', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen/b', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen/b?kolom=land', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen/q', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen/bb', status: 404 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen/snel', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen/snel?lijst=land', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen/snel?lijst=land&deel=9', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/personen/snel?lijst=onbekend', status: 200 },
  { admin: 'editor', path: '/beheer/clubs/kwaliteit', status: 200 },
  { admin: 'editor', path: '/beheer/clubs/kwaliteit?deel=9', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/namen', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/leeftijd', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/rugnummers', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/plaatsen', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/niet-beschikbaar', status: 200 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/personen', status: 404 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/personen/b', status: 404 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/niet-beschikbaar', status: 404 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/namen', status: 404 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/leeftijd', status: 404 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/rugnummers', status: 404 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/plaatsen', status: 404 },
  // The players whose numbers differ: a season with the made-up difference, and an empty one.
  { admin: 'editor', path: `/beheer/spelers/kwaliteit/spelerscijfers/${statSeasonSlug()}`, status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/spelerscijfers/1990-91', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/spelerscijfers/1989-90', status: 404 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/spelerscijfers/1990-91', status: 404 },
  // The players of whom the import says something else than the editors: the same seasons.
  { admin: 'editor', path: `/beheer/spelers/kwaliteit/spelersgegevens/${statSeasonSlug()}`, status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/spelersgegevens/1990-91', status: 200 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/spelersgegevens/1989-90', status: 404 },
  { admin: 'author', path: '/beheer/spelers/kwaliteit/spelersgegevens/1990-91', status: 404 },
  { admin: 'editor', path: '/beheer/spelers/kwaliteit/spelerscijfers/1990-91/bestaat-niet', status: 404 },
  // The lists have moved: the old addresses have no page left, no forward (#1304 to #1306).
  { admin: 'editor', path: '/beheer/kwaliteit', status: 404 },
  { admin: 'editor', path: '/beheer/kwaliteit/clubs/land', status: 404 },
  { admin: 'editor', path: '/beheer/clubnamen', status: 404 },
  { admin: 'editor', path: '/beheer/clubnamen/sv-proefdorp', status: 404 },
  { admin: 'editor', path: '/beheer/kwaliteit/1990-91', status: 404 },
  { admin: 'editor', path: '/beheer/kwaliteit/personen', status: 404 },
  { admin: 'editor', path: '/beheer/kwaliteit/personen/snel', status: 404 },
  { admin: 'editor', path: '/beheer/kwaliteit/namen', status: 404 },
  { admin: 'editor', path: '/beheer/kwaliteit/plaatsen', status: 404 },
  { admin: 'editor', path: '/beheer/kwaliteit/1990-91/spelerscijfers', status: 404 },
  { admin: 'editor', path: '/beheer/kwaliteit/1990-91/spelersgegevens', status: 404 },
  // The base of the lists under Spelers is no page.
  { admin: 'editor', path: '/beheer/spelers/kwaliteit', status: 404 },
  { admin: 'author', path: '/beheer/kwaliteit', status: 404 },
  // The overview of the articles of the editors: the first page, and the addresses that say
  // "niet gevonden": a page after the last one (the made-up articles fit on one page) and a
  // page that is not a number.
  { path: '/redactie', status: 200 },
  { path: '/redactie?pagina=2', status: 404 },
  { path: '/redactie?pagina=0', status: 404 },
  // An article of the editors, and the addresses that must say "niet gevonden": a draft, an
  // article for later, an address that isn't an article and one in capitals.
  { path: `/redactie/${testArticles.published.slug}`, status: 200 },
  { path: `/redactie/${testArticles.draft.slug}`, status: 404 },
  { path: `/redactie/${testArticles.later.slug}`, status: 404 },
  { path: '/redactie/bestaat-niet', status: 404 },
  { path: `/redactie/${testArticles.published.slug.toUpperCase()}`, status: 404 },
  { path: '/bestaat-niet', status: 404 },
  // The page that the web server shows when the app doesn't answer (#1927). Here the site
  // serves it from public, as any file.
  { path: '/storing.html', status: 200 },
  // The page that the service worker shows when opening a page gets no answer (#1928). Opened
  // with a connection, it has the text for when the site doesn't answer.
  { path: '/offline.html', status: 200 },
]

/** Puts the numbers of the made-up articles in the path. */
async function withNumbers(path: string) {
  return path.includes('{')
    ? path
        .replace('{draft}', String(await articleIdOf(testArticles.draft.slug)))
        .replace('{quiz}', path.includes('{quiz}') ? String(await editorsQuizId()) : '{quiz}')
        .replace('{account}', path.includes('{account}') ? String(await adminAccountId('editor')) : '{account}')
        .replace('{supporter}', path.includes('{supporter}') ? String(await madeUpSupporterId()) : '{supporter}')
        .replace('{mail}', path.includes('{mail}') ? String(await doubtfulMailId()) : '{mail}')
        .replace('{published}', String(await articleIdOf(testArticles.published.slug)))
        .replace('{match}', path.includes('{match}') ? String(await matchId()) : '{match}')
        .replace('{held}', path.includes('{held}') ? String(await heldMatchId()) : '{held}')
        .replace('{played}', path.includes('{played}') ? String(await playedMatchId()) : '{played}')
        .replace('{record}', path.includes('{record}') ? await recordPath() : '{record}')
        .replace('{cupRecord}', path.includes('{cupRecord}') ? await cupRecordPath() : '{cupRecord}')
        .replace('{quotedRecord}', path.includes('{quotedRecord}') ? await quotedRecordPath() : '{quotedRecord}')
        .replace(
          '{incompleteRecord}',
          path.includes('{incompleteRecord}') ? await incompleteRecordPath() : '{incompleteRecord}',
        )
        .replace('{preview}', path.includes('{preview}') ? await previewPath() : '{preview}')
        .replace('{liveRecord}', path.includes('{liveRecord}') ? await liveRecordPath() : '{liveRecord}')
        .replace('{liveMatch}', path.includes('{liveMatch}') ? String(await liveRecordMatchId()) : '{liveMatch}')
        .replace('{cupMatch}', path.includes('{cupMatch}') ? String(await cupRecordMatchId()) : '{cupMatch}')
        .replace('{quotedMatch}', path.includes('{quotedMatch}') ? String(await quotedMatchId()) : '{quotedMatch}')
        .replaceAll('{staffMember}', path.includes('{staffMember}') ? String(await staffMemberId()) : '{staffMember}')
        .replace('{player}', path.includes('{player}') ? String(await squadPlayerId()) : '{player}')
        .replaceAll('{person}', path.includes('{person}') ? String((await mergePair()).person) : '{person}')
        .replace('{otherPerson}', path.includes('{otherPerson}') ? String((await mergePair()).other) : '{otherPerson}')
        .replaceAll('{referee}', path.includes('{referee}') ? String((await refereePair()).referee) : '{referee}')
        .replace(
          '{otherReferee}',
          path.includes('{otherReferee}') ? String((await refereePair()).other) : '{otherReferee}',
        )
        .replaceAll('{club}', path.includes('{club}') ? String((await clubPair()).club) : '{club}')
        .replace('{otherClub}', path.includes('{otherClub}') ? String((await clubPair()).other) : '{otherClub}')
    : path
}

for (const { admin, path, status } of pages) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${path} in ${colorScheme}${admin === undefined ? '' : ` as a ${admin}`}`, async ({
      baseURL,
      context,
      page,
    }) => {
      // The setting of the browser, as a visitor makes it in their operating system.
      await page.emulateMedia({ colorScheme })

      if (admin) {
        await context.addCookies([adminCookie(new URL(baseURL ?? '').hostname, admin)])
      }

      const address = await withNumbers(path)
      const response = await page.goto(address)
      expect(response?.status(), `${address} must answer ${status}`).toBe(status)

      expect(await checkPage(page)).toEqual([])
    })
  }
}

// With the keyboard: Tab gets to every link and button of a public page, and each one shows
// where the focus is (see check-focus.ts). One theme is enough, and the admin checks its own
// screens.
for (const { admin, path, status } of pages) {
  if (admin === undefined && status === 200 && !path.startsWith('/beheer')) {
    test(`Tab reaches every link and button of ${path}, with a focus ring`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
      await page.goto(await withNumbers(path))
      await hydrated(page)

      expect(await checkFocus(page)).toEqual([])
    })
  }
}

// The check with Tab starts only once the scripts have run (#3089). These pages have a control
// that is there without script and goes away with it: Tab lost its place when that happened
// halfway.
for (const path of ['/nieuws', '/nieuws/podcasts', '{liveRecord}']) {
  test(`the check with Tab of ${path} waits for the scripts`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    const release = await holdScripts(page)
    // Not the load event: that waits for the scripts.
    await page.goto(await withNumbers(path), { waitUntil: 'domcontentloaded' })

    const ready = hydrated(page)
    // While the scripts are held back, the page can't get ready, so a longer wait than this one
    // can't fail. It is long enough to see a wait that doesn't wait.
    const first = await Promise.race([
      ready.then(() => 'ready'),
      new Promise((resolve) => setTimeout(resolve, 1000, 'waiting')),
    ])
    expect(first).toBe('waiting')

    release()
    await ready
    expect(await checkFocus(page)).toEqual([])
  })
}

// The introductions of players are built into the site, and the file holds none yet, so this
// check puts a made-up one where the page would, with the classes of the page (#2434). What
// the server renders is tested without a browser.
for (const colorScheme of ['light', 'dark'] as const) {
  test(`the page of a player with an introduction in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto(playerPages.forward)
    await page.getByRole('heading', { level: 1 }).evaluate((heading) => {
      heading.parentElement?.insertAdjacentHTML(
        'beforeend',
        '<p>Testspeler Een speelde in 2002/03 achtentwintig wedstrijden bij Testclub en won met 3\u2060–\u20601 van Testdorp. <span class="hf-meta hf-ai-label"><svg aria-hidden="true" class="hf-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M6.5 3.5 8 7.5l4 1.5-4 1.5"></path></svg>Gegenereerd door AI</span></p>',
      )
    })

    await expect(page.getByText('Gegenereerd door AI')).toBeVisible()
    expect(await checkPage(page)).toEqual([])
  })
}

// An old address of a player leads to his page of now, for good (#1079): the browser follows
// the 308, so the request asks without following it.
test('an old address of a player answers 308 with the address of now', async ({ request }) => {
  const response = await request.get(playerPages.old, { maxRedirects: 0 })

  expect(response.status()).toBe(308)
  expect(response.headers()['location']).toBe(playerPages.player)
})

// The table Per seizoen has a column for each figure that a season has (#1082): the made-up
// goalkeeper and forward have the table of Wikipedia for 2002/03 and nothing for 2001/02, which
// is a row of dashes with its sentence. The forward also has made-up line-ups (#1880, see
// persons.ts), which add the columns basis, geel and rood and 5 matches to the total. The
// columns by line are tested without a browser.
test('the table Per seizoen has the columns of the figures that we have, and a dash for a season without', async ({
  page,
}) => {
  await page.goto(playerPages.forward)

  // The card Cijfers van de fans has a table per season too: read the card Per seizoen only.
  const table = page.locator('[aria-labelledby="per-seizoen"]').getByRole('table')

  expect(await table.locator('thead th').allTextContents()).toEqual([
    'Seizoen',
    'gespeeld',
    'minuten',
    'basis',
    'doelpunten',
    'assists',
    'geel',
    'rood',
  ])
  await expect(table.getByRole('row', { name: /2002\/03/ })).toContainText('28')
  await expect(table.getByRole('row', { name: /2001\/02/ })).toContainText('–')
  // 28 from Wikipedia and the 5 made-up line-ups.
  await expect(table.getByRole('row', { name: /Totaal/ })).toContainText('33')
  await expect(page.getByText('Een streepje: van dat seizoen hebben we geen opstellingen.')).toBeVisible()
  await expect(page.getByText(/Cijfers van Wikipedia: \d{4}\/\d{2}/)).toBeVisible()

  await page.goto(playerPages.goalkeeper)
  expect(await table.locator('thead th').allTextContents()).toEqual(['Seizoen', 'gespeeld', 'minuten'])
})

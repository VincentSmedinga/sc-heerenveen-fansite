/*
 * The anchors we have published: the parts of a page that someone can link to
 * (`/privacy#cookies`). A link that someone put somewhere else must not break, so the smoke
 * test fails when one of these is no longer on its page (see anchorProblems). Taking one out
 * of this list is the way to say that on purpose. This module imports nothing, so the smoke
 * test can use it too.
 *
 * A heading with an anchor adds its id here, and that id stays here for as long as the link
 * may exist. When the id of a heading changes, the old one stays on the heading as an old
 * anchor (`aliases`), and both stay in the list. When a heading moves to another page, it
 * takes its anchor along, the old page redirects for good (see redirects in next.config.ts)
 * and the old path keeps its anchors here, because the smoke test follows the redirect.
 *
 * The page Updates has an anchor for each version, and the smoke test adds those from the
 * CHANGELOG, so a new version needs no line here.
 */

/**
 * The anchors of the page of a match (`/wedstrijden/2026-27/2026-10-24-testdorp-fc`), which
 * every such page has, but for "Gegevens". The address of a match depends on its day, so the
 * smoke test takes it from the sitemap and checks these on it. The card "Fan ’e tribune"
 * (#2232) is there from the kick-off, and every match page in the sitemap is of a match that
 * was played. The card "Gegevens" (#2453) is left out without a stadium, a crowd and a
 * referee; the match of the smoke test has them.
 */
export const matchPageAnchors: readonly string[] = ['verloop', 'opstelling', 'gegevens', 'tribune']

/**
 * The anchors of the page of a player (`/spelers/jan-de-vries`): the card Per seizoen (#2588),
 * which the lists of a player link back to, and the card Fan ’e tribune (#2233). The smoke test
 * takes the address from the sitemap.
 */
export const playerPageAnchors: readonly string[] = ['per-seizoen', 'tribune']

/**
 * The anchors of Speeltijd of Spelers for a season with at least five line-ups, besides those
 * of `/spelers/speeltijd` below: the card "Basisspelers per positie" (#2074). The made-up data
 * of the current season has too few line-ups for it, so the smoke test checks these on a season
 * of its own.
 */
export const seasonPitchAnchors: readonly string[] = ['basisspelers-per-positie']

/**
 * The anchor of Doelpunten of Spelers for a season with line-ups whose reports have enough
 * goals with an assist: the card "Betrokken bij doelpunten" (#2289, on Doelpunten since
 * #2311). The made-up data of the current season has eight goals, so the smoke test checks it
 * on the season of its own that has the line-ups too.
 */
export const seasonInvolvementAnchors: readonly string[] = ['assists', 'betrokken']

/**
 * The anchors of the page of one season of the cup (`/wedstrijden/beker/1992-93`): the matches
 * and the players. The smoke test checks them on a season of the made-up old matches.
 */
export const cupSeasonAnchors: readonly string[] = ['uitslagen-knvb-beker', 'speeltijd-per-speler']

/**
 * The anchor the page of a season of the cup has beside `cupSeasonAnchors` when we played for
 * the Johan Cruijff Schaal that season, in 2009/10 (#2813). The made-up data has such a match
 * only in 2004/05, a season without a match in the KNVB Beker, so its page has no card for it
 * and the test of the page checks the anchor.
 */
export const cupShieldAnchor = 'uitslagen-johan-cruijff-schaal'

/**
 * The anchors of the page of one European season (`/wedstrijden/europa/2004-05`): the matches
 * of its tournament, here the UEFA Cup, and the players. Each tournament has the anchor of its
 * card on Wedstrijden. The smoke test checks them on a season of the made-up old matches.
 */
export const europeSeasonAnchors: readonly string[] = ['uitslagen-uefa-cup', 'speeltijd-per-speler']

/** The anchors per page, as the address of the page without the part after the hash. */
export const publishedAnchors: Readonly<Record<string, readonly string[]>> = {
  '/bronnen': ['nieuws', 'podcasts', 'forum', 'wedstrijden-en-spelers', 'voorstellen', 'uitgever', 'nieuwsbrief-lc'],
  // The section Hoe we werken became Waar we voor staan and Goed om te weten (#2581). Its
  // anchor `hoe-we-werken` is gone on purpose, without an alias.
  '/over-ons': ['wie-we-zijn', 'waar-we-voor-staan', 'goed-om-te-weten', 'gegevens', 'als-app'],
  '/privacy': ['tellen', 'hosting', 'cookies', 'account', 'berichten', 'sportcast', 'andere-sites', 'vragen'],
  // The card Selectie is the only card of the page Spelers (#1218). The cards that were on the
  // page Cijfers of Spelers are on its theme pages below. The anchors of that page are gone on
  // purpose (#1890): /spelers/cijfers and the pages below it ended without a redirect. The
  // anchors `bijzondere-doelpunten`, `topscorers` and `topscorers-sinds-1990-91` are on no page
  // now: the card Bijzondere doelpunten was split into two cards, and
  // Topscorers sinds 1990/91 is part of Doelpuntenmakers.
  '/spelers': ['selectie'],
  // The theme page Doelpunten of Spelers (#1886), of a season and of all seasons. The card
  // Doelpuntenmakers is one card with one anchor, for a season and for all seasons. The card
  // Doelpunten per linie moved to Doelpunten of Wedstrijden as Per linie (#2688): its anchor
  // `doelpunten-per-linie` is gone, without an alias. Records van spelers came with #1887,
  // and Meerdere doelpunten and Strafschopnemers with #2703, in place of one card: the anchors
  // `records` and `hattricks-en-strafschoppen` are gone, without an alias. Records van
  // spelers is on Doelpunten of a season alone: all seasons has the page Records (#2762).
  // Matchwinnaars (#1892) is on both: the made-up data has wins with their minutes.
  // Assists and Invallers die scoorden came from Speeltijd (#2311): all seasons does not have
  // them. The made-up season has a report, so it has Invallers die scoorden. Assists needs a
  // list (#2707) and Betrokken bij doelpunten enough assists: see
  // `seasonInvolvementAnchors`. The old anchors on Speeltijd are gone, without an alias, and so
  // is `minuten-per-doelpunt`, the card that became a column of Doelpuntenmakers (#2484).
  '/spelers/doelpunten': [
    'doelpuntenmakers',
    'matchwinnaars',
    'records-van-spelers',
    'meerdere-doelpunten',
    'strafschopnemers',
    'invallers-die-scoorden',
  ],
  '/spelers/doelpunten/alle': ['doelpuntenmakers', 'matchwinnaars', 'meerdere-doelpunten', 'strafschopnemers'],
  // Records of Spelers (#2762, #2763). Its cards Leeftijd (`#leeftijd`) and Posities
  // (`#posities`) are not in the list: the smoke test has no date of birth and no line for its
  // scorer when it reads the page, so the page test keeps those anchors.
  '/spelers/records': ['uitschieters', 'snelheid', 'reeksen', 'trouw', 'tegenstanders'],
  // The theme page Selecties of Spelers (#1889): the two cards keep the anchors they had on
  // page Cijfers of all seasons, which is gone. Leeftijd van de selectie (#1897) is in the
  // second column.
  '/spelers/selecties': ['clubtopscorer-per-seizoen', 'leeftijd-van-de-selectie', 'meeste-seizoenen-in-de-selectie'],
  // The theme page Speeltijd of Spelers (#1888), for a season with line-ups: the cards
  // Speeltijd per speler and Formaties, which was on Rondom until #2704, then Minuten, Kaarten
  // (#1893) and Doelmannen (#1894), and Negentig minuten, Starters and Finishers (#1881). The
  // cards that were on the page Cijfers keep the anchors they had there, which is gone. Assists
  // and Invallers die scoorden moved to Doelpunten (#2311). The made-up season has a match
  // report that is klaar. Cijfers van de fans has no anchor.
  '/spelers/speeltijd': [
    'speeltijd-per-speler',
    'formaties',
    'minuten',
    'kaarten',
    'doelmannen',
    'negentig-minuten',
    'starters',
    'finishers',
  ],
  // The card Stadion(s) is on the page of every club that has one; the smoke test checks the
  // made-up club with two names of its stadium. The card Nieuws is on the page of a club that
  // headlines name (#777); the smoke test gives Testdorp FC six, so its page is the one that
  // checks it, and with it the two cards of the sidebar that it also has.
  '/tegenstanders/testdorp-fc': ['nieuws', 'plek-in-de-competitie', 'resultaten-sinds', 'toeschouwers'],
  '/tegenstanders/voorbeeld-united': ['stadion'],
  '/toegankelijkheid': ['belofte', 'wat-we-doen', 'contact', 'nagekeken'],
  '/updates': ['versie-0-1-0', 'versie-0.1.0', 'versie-0-2-0', 'versie-0.2.0'],
  // The card Onze plek door de jaren left /wedstrijden (#411), and its anchor there is gone on
  // purpose, without a redirect. The same holds for the cards with figures (#483, #774). The
  // card Verloop op de ranglijst moved to the theme page Verloop (#1816). The results are a
  // card for each competition with a result. The Eredivisie keeps the anchor `uitslagen`; the
  // made-up season has a result in each of the three competitions (#665).
  '/wedstrijden': ['programma', 'stand', 'uitslagen', 'uitslagen-knvb-beker', 'uitslagen-play-offs'],
  // The anchors of /wedstrijden/cijfers and /wedstrijden/cijfers/alle are gone on purpose
  // (#1817). The pages ended without a redirect, because the site is not public yet. Each card
  // keeps its anchor on its theme page, below. The groups of cards and the card Uitersten are
  // gone.
  //
  // The theme pages Beker and Europa (#1938), with the cards per season (#1819). The made-up
  // data has cup and European matches, so they have all four cards. The address
  // /wedstrijden/beker-en-europa is gone on purpose, without a redirect, and Per competitie
  // moved to Historie. Hoe ver we kwamen (#1939), Uitgeschakeld door (#1944) and Beslissing
  // (#2020) are the cards in the narrow column of Beker.
  '/wedstrijden/beker': ['per-seizoen', 'hoe-ver-we-kwamen', 'uitgeschakeld-door', 'beslissing'],
  // The theme page Doelpunten (#1815), of a season and of all seasons: the same three cards
  // with an anchor, and Doelpunten in een wedstrijd (#1823) is a fourth. Per linie (#2688) is
  // on the page of a season; no made-up person has a line, so all seasons leaves it out. The
  // cards with a link on the theme pages have none (#1818).
  '/wedstrijden/doelpunten': [
    'doelpunten-per-kwartier',
    'doelpunten-in-een-wedstrijd',
    'per-linie',
    'de-nul-gehouden',
    'strafschoppen',
  ],
  '/wedstrijden/doelpunten/alle': [
    'doelpunten-per-kwartier',
    'doelpunten-in-een-wedstrijd',
    'de-nul-gehouden',
    'strafschoppen',
  ],
  // The theme page Europa (#1938), split from Beker en Europa as Beker above.
  '/wedstrijden/europa': ['per-seizoen', 'europa-per-land'],
  // The theme page Historie (#1816): the chart, the table of the seasons, the head coaches and
  // Per competitie (#1938).
  '/wedstrijden/historie': [
    'onze-plek-per-seizoen',
    'seizoenen-in-cijfers',
    'resultaten-per-hoofdtrainer',
    'per-competitie',
    'eredivisie-sinds-1990-91',
  ],
  // The theme page Records (#2702). The card Mijlpalen (#1824, anchor `mijlpalen`) needs 250
  // matches of the Eredivisie in the standings, which the made-up data has not, so it is not
  // published here.
  '/wedstrijden/records': ['uitschieters', 'reeksen'],
  // The theme page Resultaten (#1814), of a season and of all seasons: the same four cards
  // with an anchor. Speelmoment was Per dag en tijd until #2700, and Hoe de wedstrijden
  // verlopen came from Seizoen with that issue.
  '/wedstrijden/resultaten': ['uitslagen-geteld', 'hoe-de-wedstrijden-verlopen', 'speelmoment', 'thuis-en-uit'],
  '/wedstrijden/resultaten/alle': ['uitslagen-geteld', 'hoe-de-wedstrijden-verlopen', 'speelmoment', 'thuis-en-uit'],
  // The theme page Rondom (#1815). The card Stadions of a
  // season is gone on purpose (#2546), so `stadions` is only on Rondom of all seasons.
  '/wedstrijden/rondom': ['toeschouwers', 'scheidsrechters-in-nederland'],
  '/wedstrijden/rondom/alle': ['toeschouwers', 'scheidsrechters-in-nederland', 'scheidsrechters-in-europa', 'stadions'],
  // The theme page Verloop (#1816). The card Verloop op de ranglijst (anchor
  // `verloop-op-de-ranglijst`) is only on a season whose results are of all clubs, which the
  // made-up current season has not, so it is not published here.
  '/wedstrijden/verloop': ['vorm', 'reeksen', 'uitschieters'],
}

// Every id on the page, with the elements that carry it.
const idPattern = /\sid="([^"]*)"/g

// The id of each heading that is a link to itself: the old anchors, empty elements, come first.
const anchoredHeadingPattern =
  /<h[2-4]\s[^>]*?\sid="([^"]*)"[^>]*>(?:<span class="hf-heading-target">.*?<\/span>)?(?:<span class="hf-heading-alias"[^>]*><\/span>)*<a class="hf-heading-link"/g

/**
 * What is wrong with the anchors on a page, as lines for a person to read; an empty list means
 * nothing. `published` is what the page promised: each of those ids must still be on the
 * page, and each heading with an anchor must be among them, so adding an anchor is as
 * deliberate as taking one away. An id that comes twice on the page makes a link ambiguous,
 * so that is wrong as well, also when it clashes with an id of something else, such as
 * the id of a list item.
 */
export function anchorProblems(page: string, html: string, published: readonly string[]) {
  const ids = [...html.matchAll(idPattern)].map(([, id]) => id ?? '')
  const problems: string[] = []

  for (const id of new Set(ids)) {
    if (ids.filter((other) => other === id).length > 1) {
      problems.push(`${page}: the id "${id}" is on the page more than once, so a link to it is ambiguous.`)
    }
  }

  for (const anchor of published) {
    if (!ids.includes(anchor)) {
      problems.push(
        `${page}: the anchor "#${anchor}" is gone. Keep it as an old anchor (aliases) on its heading, redirect the page for good if the heading moved, or take it out of src/anchors.ts on purpose.`,
      )
    }
  }

  for (const [, id] of html.matchAll(anchoredHeadingPattern)) {
    if (id !== undefined && !published.includes(id)) {
      problems.push(`${page}: the anchor "#${id}" is new. Add it to src/anchors.ts, so it is a promise from now on.`)
    }
  }

  return problems
}

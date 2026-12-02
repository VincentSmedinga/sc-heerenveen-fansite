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
 * every such page has. The address of a match depends on its day, so the smoke test takes it
 * from the sitemap and checks these on it.
 */
export const matchPageAnchors: readonly string[] = ['verloop', 'opstelling']

/** The anchors per page, as the address of the page without the part after the hash. */
export const publishedAnchors: Readonly<Record<string, readonly string[]>> = {
  '/bronnen': ['nieuws', 'podcasts', 'forum', 'wedstrijden-en-spelers', 'voorstellen', 'uitgever', 'nieuwsbrief-lc'],
  // The rules of the games (#1455), with every part on, as the smoke test starts the site.
  '/fans/spelregels': ['prognose', 'uitblinker', 'fjouwer', 'account'],
  '/over-ons': ['wie-we-zijn', 'hoe-we-werken', 'gegevens', 'als-app'],
  '/privacy': ['tellen', 'hosting', 'cookies', 'account', 'berichten', 'andere-sites', 'vragen'],
  // The card Selectie is the only card of the page Spelers (#1218). The cards Doelpuntenmakers,
  // Bijzondere doelpunten, Alle spelers, Assists and Minuten moved to /spelers/cijfers with
  // their anchors, without a redirect: a link to them on /spelers breaks. The card Sinds
  // 1990/91 and its anchor `sinds-1990-91` are on neither page now, on purpose: the card came
  // back as Topscorers sinds 1990/91 on /spelers/cijfers/alle (#1219), and an anchor follows
  // the title.
  '/spelers': ['selectie'],
  // The cards that moved from /spelers (#1218). The old anchor topscorers comes along. The
  // cards Alle spelers, Assists, Minuten (#832), Invallers die scoorden (#1224), Negentig
  // minuten, Starters and Finishers (#1881) are there for a season with a match report that is
  // klaar, which the made-up season has.
  '/spelers/cijfers': [
    'doelpuntenmakers',
    'topscorers',
    'alle-spelers',
    'bijzondere-doelpunten',
    'assists',
    'minuten',
    'invallers-die-scoorden',
    'negentig-minuten',
    'starters',
    'finishers',
    'doelpunten-per-linie',
  ],
  // All seasons (#1219). The made-up data has no hattrick, so the card Hattricks (anchor
  // `hattricks`) is left out there, as it is for any choice that has none. No person has a line
  // or a country, so the cards Doelpunten per linie and per land (#1223) are left out too. The
  // smoke test checks the cards that the made-up data has.
  '/spelers/cijfers/alle': [
    'topscorers-sinds-1990-91',
    'clubtopscorer-per-seizoen',
    'records',
    'strafschoppen',
    'meeste-seizoenen-in-de-selectie',
  ],
  // The theme page Doelpunten of Spelers (#1886), of a season and of all seasons. The card
  // Doelpuntenmakers is one card with one anchor, for a season and for all seasons. The anchor
  // `topscorers-sinds-1990-91` is only on /spelers/cijfers/alle, until #1890. The made-up
  // season has goals, so the card Doelpunten per linie is on it. No made-up person has a line
  // or a country, so that card is left out of all seasons, as on /spelers/cijfers/alle. The
  // cards Records, Hattricks and Strafschoppen came with #1887: a season has all three. All
  // seasons has Records and Strafschoppen, and leaves Hattricks out, because the made-up data
  // has no hattrick of three goals, as /spelers/cijfers/alle does.
  '/spelers/doelpunten': ['doelpuntenmakers', 'records', 'hattricks', 'strafschoppen', 'doelpunten-per-linie'],
  '/spelers/doelpunten/alle': ['doelpuntenmakers', 'records', 'strafschoppen'],
  // The theme page Historie of Spelers (#1889): the two cards keep the anchors they had on
  // /spelers/cijfers/alle.
  '/spelers/historie': ['clubtopscorer-per-seizoen', 'meeste-seizoenen-in-de-selectie'],
  // The theme page Speeltijd of Spelers (#1888), for a season with line-ups: the cards Alle
  // spelers, Minuten, Assists and Invallers die scoorden, and Negentig minuten, Starters and
  // Finishers (#1881) after them. They keep the anchors they had on /spelers/cijfers. The
  // made-up season has a match report that is klaar. Cijfers van de fans has no anchor, as on
  // Cijfers.
  '/spelers/speeltijd': [
    'alle-spelers',
    'minuten',
    'assists',
    'invallers-die-scoorden',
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
  // card Verloop op de ranglijst moved to the theme page Seizoen (#1816). The results are a
  // card for each competition with a result. The Eredivisie keeps the anchor `uitslagen`; the
  // made-up season has a result in each of the three competitions (#665).
  '/wedstrijden': ['programma', 'stand', 'uitslagen', 'uitslagen-knvb-beker', 'uitslagen-play-offs', 'hoofdtrainer'],
  // The anchors of /wedstrijden/cijfers and /wedstrijden/cijfers/alle are gone on purpose
  // (#1817). The pages ended without a redirect, because the site is not public yet. Each card
  // keeps its anchor on its theme page, below. The groups of cards and the card Uitersten are
  // gone.
  //
  // The theme page Beker en Europa (#1817), with the cards per season (#1819). The made-up
  // data has cup and European matches, so it has all four cards.
  '/wedstrijden/beker-en-europa': ['per-competitie', 'de-beker-per-seizoen', 'europa-per-land', 'europa-per-seizoen'],
  // The theme page Doelpunten (#1815), of a season and of all seasons: the same three cards
  // with an anchor, and Doelpunten in een wedstrijd (#1823) is a fourth. The cards with a link
  // on the theme pages have none (#1818).
  '/wedstrijden/doelpunten': [
    'doelpunten-per-kwartier',
    'doelpunten-in-een-wedstrijd',
    'de-nul-gehouden',
    'strafschoppen',
  ],
  '/wedstrijden/doelpunten/alle': [
    'doelpunten-per-kwartier',
    'doelpunten-in-een-wedstrijd',
    'de-nul-gehouden',
    'strafschoppen',
  ],
  // The theme page Historie (#1816): the chart, the table of the seasons and the head coaches.
  // The card Mijlpalen (#1824, anchor `mijlpalen`) needs 250 matches of the Eredivisie in the
  // standings, which the made-up data has not, so it is not published here.
  '/wedstrijden/historie': ['seizoen-voor-seizoen', 'de-seizoenen', 'resultaten-per-hoofdtrainer'],
  // The theme page Resultaten (#1814), of a season and of all seasons: the same four cards
  // with an anchor; Per dag van de week came with #1822.
  '/wedstrijden/resultaten': ['uitslagen-geteld', 'per-dag-van-de-week', 'thuis-en-uit', 'records'],
  '/wedstrijden/resultaten/alle': ['uitslagen-geteld', 'per-dag-van-de-week', 'thuis-en-uit', 'records'],
  // The theme page Rondom (#1815). Of all seasons it has no Formaties.
  '/wedstrijden/rondom': ['toeschouwers', 'scheidsrechters', 'formaties'],
  '/wedstrijden/rondom/alle': ['toeschouwers', 'scheidsrechters'],
  // The theme page Seizoen (#1816). The card Verloop op de ranglijst (anchor
  // `verloop-op-de-ranglijst`) is only on a season whose results are of all clubs, which the
  // made-up current season has not, so it is not published here.
  '/wedstrijden/seizoen': ['verloop-van-het-seizoen', 'hoe-de-wedstrijden-verlopen', 'reeksen'],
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

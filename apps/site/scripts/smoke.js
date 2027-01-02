// Starts the built site the way the host does and checks what a visitor and a search engine
// get. CI runs it on the folder it is about to deploy, so a broken copy never leaves the
// runner.
//
// The site makes its own tables when it starts, so each run that needs a database gets an empty
// one, made on the server in DATABASE_URL and dropped afterwards. That also proves that the
// folder holds the migrations.
//
//   node scripts/smoke.js <folder with apps/site/server.js>
import { connect } from '@fansite/db/client'
import { seasonOf } from '@fansite/db/season'
import { scratchDatabaseName } from '@fansite/db/test-database'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { seedLongScoreList } from '../e2e/long-score-list.ts'
import { lineUpSeasonSlug, seedSeasonLineUps } from '../e2e/season-line-ups.ts'
import {
  anchorProblems,
  cupSeasonAnchors,
  europeSeasonAnchors,
  matchPageAnchors,
  playerPageAnchors,
  publishedAnchors,
  seasonInvolvementAnchors,
  seasonPitchAnchors,
} from '../src/anchors.ts'
import { iconCache, themeScriptCache } from '../src/cache-headers.ts'
import { pages, shareImage } from '../src/pages.ts'
import { releaseNotes } from '../src/release-notes.ts'
import { anchorOf, dateOf, oldAnchorOf, releasesOf } from '../src/updates.ts'

const [folder] = process.argv.slice(2)

if (folder === undefined) {
  console.error('Usage: node scripts/smoke.js <folder with apps/site/server.js>')
  process.exit(2)
}

const databaseUrl = process.env['DATABASE_URL']

if (databaseUrl === undefined) {
  console.error('DATABASE_URL is missing: the smoke test makes a database of its own on that server.')
  process.exit(2)
}

const port = process.env['SMOKE_PORT'] ?? '3123'
const origin = `http://127.0.0.1:${port}`

// Made-up settings of the mail server, for the servers that need them to start. Nothing here
// sends mail.
const smtpSettings = {
  MAIL_FROM: 'Smoke <smoke@example.org>',
  SMTP_HOST: 'localhost',
  SMTP_PASSWORD: 'smoke',
  SMTP_PORT: '465',
  SMTP_USER: 'smoke@example.org',
}
const serverFile = path.resolve(folder, 'apps/site/server.js')

// The versions Updates must show: those in the CHANGELOG.md of this checkout that have Dutch
// sentences. The bundler puts the file into the build, and the page shows nothing when that
// fails, so the smoke test compares the two. Before the first release there is no file and no
// version.
const changelogFile = path.resolve(import.meta.dirname, '../../../CHANGELOG.md')
const releases = releasesOf(existsSync(changelogFile) ? readFileSync(changelogFile, 'utf8') : '', releaseNotes)

// The credit of Wikipedia on a page of match data: a details that is closed (it has no `open`
// attribute after its class), with "Bronnen" in the summary, and the licence and the
// time of the last reading in the fold. A page that counts across all seasons also names the
// archive of the old fansite, because the made-up matches of the seed include some of its own.
const closedSourcesDisclosure =
  /<details class="hf-meta hf-sources-disclosure"><summary>Bronnen<svg.*?<\/svg><\/summary><p>Wikipedia, licentie .*CC BY-SA 4\.0.*Laatst gelezen op/s

/** A page with data of Wikipedia has one closed fold "Bronnen", and no line "Bron:" (#2168). */
function assertOneCredit(html, path) {
  const folds = html.match(/<details class="hf-meta hf-sources-disclosure">/g) ?? []

  assert.equal(folds.length, 1, `${path} must have one fold "Bronnen"`)
  // The descriptions for search engines keep their "Bron: …", also in the data of the scripts.
  const visible = html.replace(/<meta [^>]*>|<script\b.*?<\/script>/gs, '')

  assert.doesNotMatch(visible, /Bron: Wikipedia/, path)
}

// The layers of the design system, from weak to strong, as layers.css declares them. The build
// must keep that order.
const layersFile = path.resolve(import.meta.dirname, '../../../packages/design-system/src/layers.css')
const declaredLayers = layersIn(readFileSync(layersFile, 'utf8'))
assert.ok(declaredLayers.length > 0, 'layers.css declares no layers')

/** The page of the squad of last season, which the credit of the pages with players names. */
async function addSquadPage(database) {
  const { close, pool } = connect(database)

  try {
    await pool.query(
      "INSERT INTO wikipedia_pages (season, kind, title, read_at) VALUES (?, 'squad', 'Selectie van vorig seizoen', ?)",
      [seasonsAgo(1), new Date()],
    )
  } finally {
    await close()
  }
}

/** The page of Wikipedia of this season, which the credit of the pages of Fans needs. */
async function addWikipediaPage(database) {
  const { close, pool } = connect(database)

  try {
    await pool.query(
      "INSERT INTO wikipedia_pages (season, kind, title, read_at) VALUES (?, 'standings', 'Eredivisie van dit seizoen', ?)",
      [seasonOf(new Date()), new Date()],
    )
  } finally {
    await close()
  }
}

/**
 * The bar "Op deze pagina:" links to the heading of each card from five cards on, in the order
 * of the page, and is not there with fewer (#2489).
 */
function assertCardShortcuts(html) {
  const cards = [...html.matchAll(/<h2[^>]*? id="([^"]+)"/g)].map(([, id]) => `#${id}`)
  const links = [...html.matchAll(/class="hf-page-shortcuts-link" href="(#[^"]+)">/g)].map(([, href]) => href)
  assert.deepEqual(links, cards.length < 5 ? [] : cards)
}

/** This day some years ago. */
function dayYearsAgo(years) {
  const now = new Date()

  return new Date(Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate()))
}

/** The season that some years ago was the current one, such as `2024/25`. */
const seasonsAgo = (years) => seasonOf(dayYearsAgo(years))

/**
 * Gives the card "Onze plek per seizoen" three seasons: the one of the seed and our row in
 * the table of the two seasons before it, the older one with two points taken off, and the row
 * of Testdorp FC in them, for its card "De plek van <club> en de onze", and a club far below
 * us, so that we are in the middle of the three of the card "Eredivisie sinds 1990/91" on
 * Historie. These seasons have a table and no matches, so their rows are not links. Each row
 * has 800 points more than its matches give, so that the sums of the card have four digits and
 * a thousands point, as the real ones do (#2062).
 */
async function addEarlierStandings(database) {
  const { close, pool } = connect(database)

  try {
    for (const [yearsAgo, position, pointsDeducted, theirs] of [
      [2, 3, 0, 12],
      [3, 5, 2, 9],
    ]) {
      const day = dayYearsAgo(yearsAgo)

      await pool.query(
        "INSERT INTO standings (season, position, club, played, won, drawn, lost, goals_for, goals_against, goal_difference, points, points_deducted, valid_on) VALUES (?, ?, 'sc Heerenveen', 34, 18, 6, 10, 60, 40, 20, ?, ?, ?)",
        [seasonOf(day), position, 860 - pointsDeducted, pointsDeducted, day.toISOString().slice(0, 10)],
      )
      await pool.query(
        "INSERT INTO standings (season, position, club, played, won, drawn, lost, goals_for, goals_against, goal_difference, points, points_deducted, valid_on) VALUES (?, ?, 'Testdorp FC', 34, 18, 6, 10, 60, 40, 20, 860, 0, ?)",
        [seasonOf(day), theirs, day.toISOString().slice(0, 10)],
      )
      await pool.query(
        "INSERT INTO standings (season, position, club, played, won, drawn, lost, goals_for, goals_against, goal_difference, points, points_deducted, valid_on) VALUES (?, 15, 'Oefenveld AFC', 34, 8, 6, 20, 30, 70, -40, 830, 0, ?)",
        [seasonOf(day), day.toISOString().slice(0, 10)],
      )
    }
  } finally {
    await close()
  }
}

/**
 * Gives SV Proefdorp a list of names of its own: an older name, and the name of now from the
 * season 2012/13, with a note. Its page then says "Eerder" from the list.
 */
async function addProefdorpNames(database) {
  const { close, pool } = connect(database)

  try {
    const [[{ club }]] = await pool.query("SELECT club_id AS club FROM matches WHERE opponent = 'SV Proefdorp' LIMIT 1")

    await pool.query(
      'INSERT INTO club_name_periods (club_id, position, name, start_season, start_day, note) VALUES (?, 0, ?, NULL, NULL, NULL), (?, 1, ?, ?, NULL, ?)',
      [
        club,
        'Proefdorp Boys',
        club,
        'SV Proefdorp',
        '2012/13',
        'De club koos een nieuwe naam, en de bond keurde hem goed op 5 juni 2012.',
      ],
    )
  } finally {
    await close()
  }
}

/**
 * Gives SV Proefdorp, a club with a cup tie to come and no match played, home grounds: its
 * sportpark, a ground it played on for a while from a day, with a note, and the sportpark again
 * from a season. Its page then has the card Stadions although the matches name no stadium.
 */
async function addProefdorpStadiums(database) {
  const { close, pool } = connect(database)

  try {
    const [[{ club }]] = await pool.query("SELECT club_id AS club FROM matches WHERE opponent = 'SV Proefdorp' LIMIT 1")
    // The seed may have given the club a ground already, from what its matches say.
    await pool.query('DELETE FROM club_home_grounds WHERE club_id = ?', [club])
    const [{ insertId: sportpark }] = await pool.query('INSERT INTO stadiums () VALUES ()')
    const [{ insertId: temporary }] = await pool.query('INSERT INTO stadiums () VALUES ()')

    await pool.query('INSERT INTO stadium_names (stadium_id, position, name) VALUES (?, 0, ?), (?, 0, ?)', [
      sportpark,
      'Sportpark Proefdorp',
      temporary,
      'Stadion Tijdelijk',
    ])
    await pool.query(
      'INSERT INTO club_home_grounds (club_id, stadium_id, position, start_season, start_day, note) VALUES (?, ?, 0, NULL, NULL, NULL), (?, ?, 1, NULL, ?, ?), (?, ?, 2, ?, NULL, NULL)',
      [
        club,
        sportpark,
        club,
        temporary,
        '2019-08-10',
        'Proefdorp speelde tijdelijk elders.',
        club,
        sportpark,
        '2020/21',
      ],
    )
  } finally {
    await close()
  }
}

/**
 * A record of the match of last season that ended without a goal against, with eleven made-up
 * starters, so it counts for our players. One of them is a made-up goalkeeper who played it
 * whole, got a yellow card and gave an assist, so he has the pages with assists, cards and
 * clean sheets (#2526). He is new, so the site has not read his seasons before.
 */
async function addProefkeeper(database) {
  const { close, pool } = connect(database)

  try {
    const [[{ id }]] = await pool.query(
      "SELECT m.id FROM matches m JOIN match_goals g ON g.match_id = m.id WHERE m.season = ? AND m.goals_against = 0 AND g.wikipedia_page = 'Wouter Proefman'",
      [seasonsAgo(1)],
    )
    const [{ insertId: keeper }] = await pool.query(
      "INSERT INTO persons (name, given_name, family_name, line, country, slug) VALUES ('Wouter Proefkeeper', 'Wouter', 'Proefkeeper', 'doelman', 'NL', 'wouter-proefkeeper')",
    )

    await pool.query("INSERT INTO person_slugs (slug, person_id) VALUES ('wouter-proefkeeper', ?)", [keeper])

    const [{ insertId: playerId }] = await pool.query(
      "INSERT INTO players (season, name, search_term, person_id) VALUES (?, 'Wouter Proefkeeper', 'proefkeeper', ?)",
      [seasonsAgo(1), keeper],
    )

    await pool.query("INSERT INTO match_records (match_id, status) VALUES (?, 'klaar')", [id])

    const [{ insertId: appearance }] = await pool.query(
      "INSERT INTO match_appearances (match_id, ours, player_id, name, starter, place) VALUES (?, 1, ?, 'Wouter Proefkeeper', 1, 1)",
      [id, playerId],
    )

    // The other ten starters have no person, so they get no page of their own.
    for (let place = 2; place <= 11; place += 1) {
      await pool.query('INSERT INTO match_appearances (match_id, ours, name, starter, place) VALUES (?, 1, ?, 1, ?)', [
        id,
        `Proefmaat ${place}`,
        place,
      ])
    }

    await pool.query(
      "INSERT INTO match_cards (match_id, ours, appearance_id, kind, minute) VALUES (?, 1, ?, 'geel', 33)",
      [id, appearance],
    )
    await pool.query('UPDATE match_goals SET assist_appearance_id = ? WHERE match_id = ? AND minute = 60', [
      appearance,
      id,
    ])
  } finally {
    await close()
  }
}

/**
 * Gives the made-up scorer Wouter Proefman a person with a row in the squad of last season and
 * the address of his page, as the site gives it when it starts (see `updatePlayerAddresses`),
 * so the check can open the page of a player (#1079).
 */
async function addProefmanPage(database) {
  const { close, pool } = connect(database)

  try {
    const [{ insertId }] = await pool.query(
      "INSERT INTO persons (name, given_name, family_name, line, country, birth_date, birth_date_precision, slug) VALUES ('Wouter Proefman', 'Wouter', 'Proefman', 'aanvaller', 'NL', '1990-03-14', 'day', 'wouter-proefman')",
    )

    await pool.query("INSERT INTO person_slugs (slug, person_id) VALUES ('wouter-proefman', ?)", [insertId])
    await pool.query(
      "INSERT INTO players (season, name, search_term, person_id) VALUES (?, 'Wouter Proefman', 'proefman', ?)",
      [seasonsAgo(1), insertId],
    )
    // His goal of last season is his by the person too, so he has the page of goals (#2525).
    await pool.query(
      "UPDATE match_goals g JOIN matches m ON m.id = g.match_id SET g.person_id = ? WHERE g.wikipedia_page = 'Wouter Proefman' AND g.ours = 1 AND m.season = ?",
      [insertId, seasonsAgo(1)],
    )
  } finally {
    await close()
  }
}

/**
 * Gives Testdorp FC four more played home matches in the Eredivisie, one to four years ago, so
 * with the one of the seed it has the five that the card Doelpuntenmakers needs. Three of them
 * have scorers and the fourth has a score without scorers, so the count line shows.
 * Three have a number of visitors and one has none, so the card Toeschouwers tegen Testdorp FC
 * has an average, a largest number and an empty place, next to the match of the seed.
 */
async function addTestdorpMeetings(database) {
  const { close, pool } = connect(database)
  const meetings = [
    {
      against: 0,
      attendance: 20500,
      for: 2,
      goals: [
        [12, 'Wouter Proefman'],
        [60, 'Rick Demo'],
      ],
      yearsAgo: 1,
    },
    { against: 1, attendance: null, for: 0, goals: [], yearsAgo: 2 },
    { against: 1, attendance: 18750, for: 1, goals: [[30, 'Rick Demo']], yearsAgo: 3 },
    { against: 0, attendance: 22000, for: 3, goals: [], yearsAgo: 4 },
  ]

  try {
    const [[{ club }]] = await pool.query("SELECT club_id AS club FROM matches WHERE opponent = 'Testdorp FC' LIMIT 1")

    for (const { against, attendance, for: scored, goals, yearsAgo } of meetings) {
      const now = new Date()
      const day = new Date(Date.UTC(now.getUTCFullYear() - yearsAgo, now.getUTCMonth(), now.getUTCDate(), 18, 45))
      const [{ insertId }] = await pool.query(
        "INSERT INTO matches (season, competition, round, opponent, club_id, home, status, goals_for, goals_against, match_date, kickoff_at, attendance) VALUES (?, 'Eredivisie', 'Speelronde 1', 'Testdorp FC', ?, 1, 'played', ?, ?, ?, ?, ?)",
        [seasonOf(day), club, scored, against, day.toISOString().slice(0, 10), day, attendance],
      )

      for (const [minute, page] of goals) {
        await pool.query(
          'INSERT INTO match_goals (match_id, ours, minute, player, wikipedia_page) VALUES (?, 1, ?, ?, ?)',
          [insertId, minute, page.split(' ').at(-1), page],
        )
      }
    }
  } finally {
    await close()
  }
}

/**
 * Gives Testdorp FC six headlines in the news, on the first feed of a news source that is
 * switched on, with a row in `item_clubs` each, so its page has the card "Nieuws over Testdorp
 * FC" with the newest five of them.
 */
async function addTestdorpNews(database) {
  const { close, pool } = connect(database)

  try {
    const [[feed]] = await pool.query(
      "SELECT feeds.id AS feed, feeds.source_id AS source FROM feeds INNER JOIN sources ON sources.id = feeds.source_id WHERE sources.kind = 'news' AND sources.enabled = 1 ORDER BY feeds.id LIMIT 1",
    )

    assert.ok(feed, 'the seed has a feed of a news source')

    for (let number = 1; number <= 6; number++) {
      const [{ insertId }] = await pool.query(
        'INSERT INTO items (feed_id, source_id, item_key, url, title, published_at) VALUES (?, ?, ?, ?, ?, ?)',
        [
          feed.feed,
          feed.source,
          `smoke-testdorp-${number}`,
          `https://smoke.test/testdorp-${number}`,
          `Testdorp FC-kop ${number}`,
          new Date(Date.now() - number * 60 * 60 * 1000),
        ],
      )

      await pool.query('INSERT INTO item_clubs (item_id, club) VALUES (?, ?)', [insertId, 'Testdorp FC'])
    }
  } finally {
    await close()
  }
}

/**
 * Checks what the admin sends on this environment, whichever it is: a visitor without a session
 * goes to the login page, and every response under /beheer, a redirect too, keeps search
 * engines and caches away and sends no referrer. Returns the responses of the login pages, so
 * the caller can look at more.
 */
async function checkAdmin() {
  const admin = await fetch(`${origin}/beheer`, { redirect: 'manual' })
  assert.equal(admin.status, 307)
  assert.equal(new URL(admin.headers.get('location') ?? '', origin).pathname, '/beheer/inloggen')

  const responses = [admin]

  for (const path of ['/beheer/inloggen', '/beheer/inloggen/verstuurd', '/beheer/inloggen/bevestigen?token=onbekend']) {
    const response = await fetch(origin + path)
    const html = await response.text()
    assert.equal(response.status, 200, path)
    assert.match(html, /<meta name="robots" content="noindex, nofollow"\/>/, path)
    assert.doesNotMatch(html, /<link rel="canonical"/, path)
    responses.push(response)
  }

  // The list of items in both of its groups, the pages of the articles, the preview of a draft
  // and the versions among them, and the numbers of the visit, are no page for a visitor
  // without a session either.
  for (const path of [
    '/beheer/berichten',
    '/beheer/berichten?toon=niet-op-de-site&redactie=1&q=kop',
    '/beheer/berichten/mail/1',
    '/beheer/artikelen',
    '/beheer/artikelen/nieuw',
    '/beheer/artikelen/1',
    '/beheer/artikelen/1/versies/1',
    '/beheer/artikelen/1/voorbeeld',
    '/beheer/clubs/kwaliteit',
    '/beheer/wedstrijden/kwaliteit',
    '/beheer/wedstrijden/kwaliteit/2005-06',
    '/beheer/spelers/kwaliteit/personen',
    '/beheer/spelers/kwaliteit/personen/b',
    '/beheer/spelers/kwaliteit/personen/snel',
    '/beheer/spelers/kwaliteit/namen',
    '/beheer/spelers/kwaliteit/niet-beschikbaar',
    '/beheer/wedstrijden/kwaliteit/formaties',
    '/beheer/spelers/kwaliteit/plaatsen',
    '/beheer/spelers',
    '/beheer/spelers/nieuw?seizoen=2025-26&q=jansen',
    '/beheer/spelers/1',
    '/beheer/stadions',
    '/beheer/stadions/stadion/nieuw',
    '/beheer/stadions/clubs',
    '/beheer/stadions/clubs?tonen=thuisvelden&q=proef',
    '/beheer/stadions/voorbeeld-united',
    '/beheer/clubs',
    '/beheer/clubs?tonen=eigen-lijst&q=proef',
    '/beheer/clubs/voorbeeld-united',
    '/beheer/scheidsrechters',
    '/beheer/scheidsrechters/1',
    '/beheer/scheidsrechters/samenvoegen',
    '/beheer/clubs/samenvoegen',
    '/beheer/supporters/adressen',
  ]) {
    const response = await fetch(origin + path, { redirect: 'manual' })
    assert.equal(response.status, 307, path)
    assert.equal(new URL(response.headers.get('location') ?? '', origin).pathname, '/beheer/inloggen', path)
    responses.push(response)
  }

  const login = await (await fetch(`${origin}/beheer/inloggen`)).text()
  assert.match(login, /<h1[^>]*>Inloggen voor beheer<\/h1>/)
  assert.match(login, /<input[^>]*type="email"/)
  assert.doesNotMatch(login, /type="password"/)

  for (const response of [...responses, await fetch(`${origin}/beheer/bestaat-niet`)]) {
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow', response.url)
    // Next.js sends a longer value of its own for a page it renders on each request (`private,
    // no-cache, no-store, ...`).
    assert.match(response.headers.get('cache-control') ?? '', /(?:^|,\s*)no-store(?:,|$)/, response.url)
    assert.equal(response.headers.get('referrer-policy'), 'same-origin', response.url)
    assert.equal(response.headers.get('set-cookie'), null, `${response.url} sets a cookie without a login`)
  }

  const robots = await (await fetch(`${origin}/robots.txt`)).text()
  assert.match(robots, /^Disallow: \/beheer$/m, 'robots.txt must refuse /beheer')

  return responses
}

/**
 * Checks the anchors of the pages (see src/anchors.ts): every anchor we published is still on
 * its page, every heading with an anchor is among them, and no id comes twice on a page. A
 * page that moved must redirect for good, and the anchor is looked for where it ends up: the
 * browser keeps the part after the hash through a redirect that has none of its own.
 */
async function checkAnchors() {
  // Each version on Updates is an anchor, with the id it had before anchors had rules as an old
  // anchor, so a new version needs no line in src/anchors.ts.
  const versions = releases.flatMap((release) => [anchorOf(release), oldAnchorOf(release)])
  const published = {
    ...Object.fromEntries(pages.map(({ path }) => [path, []])),
    ...publishedAnchors,
    '/updates': [...new Set([...(publishedAnchors['/updates'] ?? []), ...versions])],
  }
  // The page of a match has the same anchors whatever its address, and its address depends on
  // the day, so it comes from the sitemap: the first match, which has a record.
  const sitemap = await (await fetch(`${origin}/sitemap.xml`)).text()
  const matchPage = [...sitemap.matchAll(/<loc>[^<]*?(\/wedstrijden\/\d{4}-\d{2}\/[^<]+)<\/loc>/g)][0]?.[1]

  if (matchPage !== undefined) {
    published[matchPage] = [...matchPageAnchors]
    await checkMatchShareImage(await (await fetch(origin + matchPage)).text(), matchPage)
  }

  // The same for the page of a player: the first name in the sitemap that is no page Spelers.
  const playerPage = [...sitemap.matchAll(/<loc>[^<]*?(\/spelers\/[^</]+)<\/loc>/g)]
    .map(([, path]) => path)
    .find(
      (path) =>
        !(path in publishedAnchors) && !/\/(\d{4}-\d{2}|doelpunten|historie|overzicht|speeltijd|zoeken)$/.test(path),
    )

  if (playerPage !== undefined) {
    published[playerPage] = [...playerPageAnchors]
  }

  const problems = []

  for (const [page, anchors] of Object.entries(published)) {
    let response = await fetch(origin + page, { redirect: 'manual' })

    for (let hops = 0; response.status >= 300 && response.status < 400; hops += 1) {
      assert.ok(
        response.status === 301 || response.status === 308,
        `${page} redirects, but not for good (${response.status}), so the links to its anchors keep going to the old address`,
      )
      assert.ok(hops < 3, `${page} redirects more than three times`)
      response = await fetch(new URL(response.headers.get('location') ?? '', origin), { redirect: 'manual' })
    }

    assert.equal(response.status, 200, page)
    problems.push(...anchorProblems(page, await response.text(), anchors))
  }

  assert.deepEqual(problems, [], `\n${problems.join('\n')}`)
}

/**
 * Checks the links from a card to the card that belongs with it (#2706): each is on its page,
 * with the text that says where it goes, and the page it leads to has the card of its anchor.
 * No season of the made-up data has our results against every club, so none has the card
 * Opvallende uitslagen with its link: its page test covers the address, and `checkAnchors` that
 * Resultaten has the card Thuis en uit.
 */
async function checkCardLinks() {
  const links = [
    ['/wedstrijden/verloop', 'Naar de records van alle seizoenen'],
    ['/wedstrijden/verloop', 'Naar de reeksen door de jaren'],
    ['/spelers/doelpunten', 'Naar de records van wedstrijden'],
    ['/tegenstanders/testdorp-fc', 'Naar alle toeschouwers'],
  ]

  for (const [page, text] of links) {
    const html = await (await fetch(origin + page)).text()
    const found = [...html.matchAll(/<a [^>]*?href="([^"]+)"[^>]*>(.*?)<\/a>/gs)].filter(
      ([, , words]) => words.replaceAll(/<[^>]*>|\u2060/g, '') === text,
    )

    assert.equal(found.length, 1, `${page} must have one link "${text}"`)

    const target = new URL(found[0][1].replaceAll('&amp;', '&'), origin)
    const response = await fetch(target)

    assert.equal(response.status, 200, `"${text}" on ${page} leads to ${target.pathname}`)
    assert.ok(
      (await response.text()).includes(`id="${target.hash.slice(1)}"`),
      `"${text}" on ${page} leads to ${target.pathname}, which has no card ${target.hash}`,
    )
  }
}

/**
 * Fetches the feed of Updates and checks it: RSS, an item per version, and links to the site in
 * `siteOrigin`.
 */
async function checkFeed(siteOrigin) {
  const feed = await fetch(`${origin}/updates/feed.xml`)
  const xml = await feed.text()
  assert.equal(feed.status, 200)
  assert.equal(feed.headers.get('content-type'), 'application/rss+xml; charset=utf-8')
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0"/)
  assert.ok(xml.includes(`<link>${siteOrigin}/updates</link>`), `the feed doesn't link to ${siteOrigin}`)
  assert.equal(xml.match(/<item>/g)?.length ?? 0, releases.length)

  for (const { version } of releases) {
    assert.ok(xml.includes(`<link>${siteOrigin}/updates#${oldAnchorOf({ version })}</link>`), `no link to ${version}`)
  }

  return feed
}

/**
 * Checks that the site serves the manifest and the icons itself, with the right type, and that
 * they are what the manifest says: PNGs of the sizes in the manifest, and an icon file that
 * starts with an icon header. Returns the responses, so the caller can check their headers.
 */
async function checkIcons() {
  const manifestResponse = await fetch(`${origin}/manifest.webmanifest`)
  const manifest = await manifestResponse.json()
  assert.equal(manifestResponse.status, 200)
  assert.match(manifestResponse.headers.get('content-type') ?? '', /^application\/manifest\+json/)
  assert.equal(manifest.name, 'sc Heerenveen Fansite')
  assert.equal(manifest.short_name, 'Fansite')
  assert.equal(manifest.start_url, '/')
  assert.equal(manifest.lang, 'nl')
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.icons.length, 3)

  const responses = [manifestResponse]

  for (const { sizes, src, type } of manifest.icons) {
    const icon = await fetch(origin + src)
    const bytes = new Uint8Array(await icon.arrayBuffer())
    const view = new DataView(bytes.buffer)
    assert.equal(icon.status, 200, src)
    assert.equal(icon.headers.get('content-type'), type, src)
    assert.deepEqual([...bytes.slice(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], src)
    assert.equal(`${view.getUint32(16)}x${view.getUint32(20)}`, sizes, src)
    responses.push(icon)
  }

  const appleIcon = await fetch(`${origin}/apple-touch-icon.png`)
  const appleBytes = new Uint8Array(await appleIcon.arrayBuffer())
  assert.equal(appleIcon.status, 200)
  assert.equal(appleIcon.headers.get('content-type'), 'image/png')
  assert.deepEqual(
    [new DataView(appleBytes.buffer).getUint32(16), new DataView(appleBytes.buffer).getUint32(20)],
    [180, 180],
  )

  const favicon = await fetch(`${origin}/favicon.ico`)
  const faviconBytes = new Uint8Array(await favicon.arrayBuffer())
  assert.equal(favicon.status, 200)
  assert.match(favicon.headers.get('content-type') ?? '', /^image\/(?:x-icon|vnd\.microsoft\.icon)$/)
  // An icon file starts with two zero bytes, the type 1 for an icon and the number of images.
  assert.deepEqual([...faviconBytes.slice(0, 4)], [0, 0, 1, 0])
  assert.ok(faviconBytes[4] > 0, '/favicon.ico holds no image')

  const svg = await fetch(`${origin}/icon.svg`)
  assert.equal(svg.status, 200)
  assert.equal(svg.headers.get('content-type'), 'image/svg+xml')
  assert.match(await svg.text(), /^<svg /)
  // The files in public/ have no hash in their name, so a short cache (src/cache-headers.ts).
  assert.equal(svg.headers.get('cache-control'), iconCache)
  assert.equal(favicon.headers.get('cache-control'), iconCache)
  assert.equal((await fetch(`${origin}/theme.js`)).headers.get('cache-control'), themeScriptCache)

  return [...responses, appleIcon, favicon, svg]
}

/**
 * Checks that the page links to the manifest and the icons, which come from our own server, and
 * that the browser gets the colours of the header and the short name for the home screen of an
 * iPhone. The strip that gives Safari on an iPhone the colour of its status bar is there, and
 * is not taken off the page.
 */
function checkIconTags(path, html) {
  assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest"/, path)
  assert.match(html, /<link rel="icon" href="\/icon\.svg" type="image\/svg\+xml"/, path)
  assert.match(html, /<link rel="icon" href="\/favicon\.ico" sizes="16x16 32x32 48x48" type="image\/x-icon"/, path)
  assert.match(
    html,
    /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png" sizes="180x180" type="image\/png"/,
    path,
  )
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="Fansite"/, path)
  assert.match(html, /<meta name="theme-color" content="#[0-9a-f]{6}" media="\(prefers-color-scheme: light\)"/, path)
  assert.match(html, /<meta name="theme-color" content="#[0-9a-f]{6}" media="\(prefers-color-scheme: dark\)"/, path)
  assert.match(html, /<div aria-hidden="true" class="hf-page-top-edge"><\/div>/, path)
}

/**
 * Checks that a page gives the layers of the design system their declared order. A browser
 * orders the layers by their first appearance, across all the stylesheets of the page in the
 * order of the links. So the statement with the order must come before the first block of any
 * layer. The bundler once put it at the end, and typography beat the components.
 */
async function checkLayerOrder(pageUrl, html) {
  const links = html.match(/<link\b[^>]*>/gi) ?? []
  let css = ''

  for (const link of links.filter((tag) => /\srel="stylesheet"/i.test(tag))) {
    const href = link.match(/\shref="([^"]*)"/i)?.[1]
    assert.ok(href, `${pageUrl} has a stylesheet without an address`)
    css += await (await fetch(new URL(href, pageUrl))).text()
  }

  assert.deepEqual(
    layersIn(css).filter((layer) => layer.startsWith('hf.')),
    declaredLayers,
    `${pageUrl} doesn't order the layers of the design system as layers.css does`,
  )
}

/** The same for the page of a match (#2903), and no card for a match that does not exist. */
async function checkMatchShareImage(html, address) {
  const card = `/deelafbeelding${address.replace('/wedstrijden/', '/wedstrijd/')}`

  await checkShareCard(html, card, /sc Heerenveen.*sc\.heerenveen\.org$/)
  assert.equal((await fetch(`${origin}/deelafbeelding/wedstrijd/2026-27/1999-01-01-niemand`)).status, 404)
}

/**
 * Checks the tags of a page for search engines and for shared links: the description, the
 * canonical URL and the Open Graph tags with the address of `siteOrigin`, and a picture that
 * comes from that same domain and that the site serves.
 */
async function checkMetaTags(path, html, siteOrigin) {
  const url = `${siteOrigin}${path}`
  const description = pages.find((page) => page.path === path)?.description
  const content = (attribute, name) =>
    [...html.matchAll(new RegExp(`<meta ${attribute}="${name}" content="([^"]*)"`, 'g'))].map(([, value]) => value)

  assert.deepEqual(html.match(/<link rel="canonical" href="[^"]*"/g), [`<link rel="canonical" href="${url}"`], path)
  assert.deepEqual(content('name', 'description'), [description], path)
  assert.deepEqual(content('property', 'og:url'), [url], path)
  assert.deepEqual(content('property', 'og:description'), [description], path)
  assert.deepEqual(content('property', 'og:type'), ['website'], path)
  assert.deepEqual(content('property', 'og:site_name'), ['sc Heerenveen Fansite'], path)
  assert.deepEqual(content('property', 'og:locale'), ['nl_NL'], path)
  assert.equal(content('property', 'og:title').length, 1, path)
  assert.deepEqual(content('property', 'og:image'), [`${siteOrigin}${shareImage.path}`], path)
  assert.deepEqual(content('property', 'og:image:width'), [String(shareImage.width)], path)
  assert.deepEqual(content('property', 'og:image:height'), [String(shareImage.height)], path)
  assert.deepEqual(content('property', 'og:image:alt'), [shareImage.alt], path)
}

/**
 * Checks the share image of a player from the assembled folder (#2902): the page names it, with
 * the address of production, and the server draws it with the fonts and the shield of that
 * folder.
 */
async function checkPlayerShareImage(html) {
  const alt = /^Wouter Proefman, aanvaller, .*sc\.heerenveen\.org$/

  await checkShareCard(html, '/deelafbeelding/speler/wouter-proefman', alt)
  assert.equal((await fetch(`${origin}/deelafbeelding/speler/niemand`)).status, 404)
}

/** The page names the card of `path`, which is drawn: the shield is kept a short time only. */
async function checkShareCard(html, path, altText) {
  const address = /<meta property="og:image" content="([^"]*)"/.exec(html)?.[1] ?? ''
  const { pathname, search } = new URL(address)

  assert.equal(pathname, path)
  assert.match(/<meta property="og:image:alt" content="([^"]*)"/.exec(html)?.[1] ?? '', altText, path)

  const image = await fetch(origin + pathname + search)
  const bytes = new Uint8Array(await image.arrayBuffer())
  const view = new DataView(bytes.buffer)

  assert.equal(image.status, 200, path)
  assert.equal(image.headers.get('content-type'), 'image/png', path)
  assert.equal(image.headers.get('cache-control'), 'public, max-age=31536000, immutable', `${path} was not drawn`)
  assert.deepEqual([view.getUint32(16), view.getUint32(20)], [shareImage.width, shareImage.height])
  assert.ok(bytes.length < 600_000, `the card ${path} is ${bytes.length} bytes`)
}

/** Checks that the site serves the picture for shared links itself, as a PNG. */
async function checkShareImage() {
  const image = await fetch(origin + shareImage.path)
  const bytes = new Uint8Array(await image.arrayBuffer())
  assert.equal(image.status, 200)
  assert.equal(image.headers.get('content-type'), 'image/png')
  // The PNG signature, then the width and height in the first chunk.
  assert.deepEqual([...bytes.slice(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const view = new DataView(bytes.buffer)
  assert.deepEqual([view.getUint32(16), view.getUint32(20)], [shareImage.width, shareImage.height])

  return image
}

/**
 * Fetches the sitemap and checks it: the pages of the site, then the page of each club and the
 * page of each match with a record and of each played match without one, each with the address
 * of `siteOrigin` (the clubs only when
 * the database has matches), and nothing
 * but the addresses (no lastmod, changefreq or priority). The feed of Updates is not a page, so
 * it is not in it.
 */
async function checkSitemap(siteOrigin, { clubs: hasClubs }) {
  const sitemap = await fetch(`${origin}/sitemap.xml`)
  const xml = await sitemap.text()
  assert.equal(sitemap.status, 200)
  assert.match(sitemap.headers.get('content-type') ?? '', /^application\/xml/)
  const locations = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, location]) => location)
  const listed = pages.map(({ path }) => `${siteOrigin}${path}`)
  assert.deepEqual(locations.slice(0, listed.length), listed)
  // Then the page of each club the made-up matches have, then the page of each match that has
  // a record that is klaar or was played without one, then the page of each player with an
  // address, and nothing else.
  const rest = locations.slice(listed.length)
  const clubs = rest.filter((location) => location.startsWith(`${siteOrigin}/tegenstanders/`))
  const records = rest.filter((location) => location.startsWith(`${siteOrigin}/wedstrijden/`))
  const players = rest.filter((location) => /\/spelers\/[a-z0-9-]+$/u.test(location))
  const goalPages = rest.filter((location) => /\/spelers\/[a-z0-9-]+\/doelpunten$/u.test(location))
  const listPages = rest.filter((location) =>
    /\/spelers\/[a-z0-9-]+\/(assists|cijfers|kaarten|de-nul)$/u.test(location),
  )
  assert.equal(rest.length, clubs.length + records.length + players.length + goalPages.length + listPages.length)
  assert.equal(
    clubs.includes(`${siteOrigin}/tegenstanders/testdorp-fc`),
    hasClubs,
    'the page of a club is listed when there are matches',
  )
  assert.equal(clubs.length > 0, hasClubs)
  assert.equal(
    clubs.includes(`${siteOrigin}/tegenstanders/testdorp-fc/doelpuntenmakers`),
    hasClubs,
    'the page of the scorers against a club is listed for a club with five played matches',
  )
  assert.ok(
    records.every((location) => /\/wedstrijden\/\d{4}-\d{2}\/\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/u.test(location)),
    'the page of a match is the season, the day and the club',
  )
  assert.doesNotMatch(xml, /lastmod|changefreq|priority|feed\.xml/)

  return sitemap
}

/**
 * Lists the names of the cascade layers in some CSS, in the order they first appear in a
 * statement or a block.
 */
function layersIn(css) {
  const layers = []

  for (const [, names] of css.replaceAll(/\/\*[\s\S]*?\*\//g, '').matchAll(/@layer\s+([^;{]*)[;{]/g)) {
    for (const name of names.split(',').map((candidate) => candidate.trim())) {
      if (name !== '' && !layers.includes(name)) {
        layers.push(name)
      }
    }
  }

  return layers
}

/**
 * Finds every address a page loads by itself: scripts, stylesheets, fonts, images, media and
 * frames, in the HTML and in the stylesheets it links. A link to another site (`<a href>`)
 * isn't loaded until a visitor follows it, so it isn't one of them.
 */
async function loadedUrls(pageUrl, html) {
  // The canonical URL names the page itself, with the address of the environment. A browser
  // doesn't load it.
  const tags = (html.match(/<(?:audio|embed|iframe|img|link|object|script|source|track|video)\b[^>]*>/gi) ?? []).filter(
    (tag) => !/\srel="canonical"/i.test(tag),
  )
  const urls = tags.flatMap((tag) =>
    [...tag.matchAll(/\s(?:data|href|poster|src|srcset)="([^"]*)"/gi)].flatMap(([, value]) =>
      value.split(',').map((candidate) => new URL(candidate.trim().split(/\s+/)[0], pageUrl)),
    ),
  )
  const stylesheets = urls.filter((url) => url.origin === origin && url.pathname.endsWith('.css'))

  for (const stylesheet of stylesheets) {
    const css = await (await fetch(stylesheet)).text()

    for (const [, , value] of css.matchAll(/(?:url\(|@import\s+)\s*(['"]?)([^'")\s;]+)\1/g)) {
      urls.push(new URL(value, stylesheet))
    }
  }

  return urls
}

async function waitUntilUp(server) {
  for (let attempt = 0; attempt < 60; attempt++) {
    assert.equal(server.exitCode, null, 'the server stopped while starting')

    try {
      await fetch(origin)
      return
    } catch {
      await sleep(500)
    }
  }

  assert.fail('the server did not answer within 30 seconds')
}

/**
 * Makes an empty database on the server in DATABASE_URL, runs the checks with its address and
 * always drops it again.
 */
async function withEmptyDatabase(checks) {
  const server = new URL(databaseUrl)
  server.pathname = ''
  const name = scratchDatabaseName('smoke', databaseUrl)
  const { close, pool } = connect(server.href)

  try {
    await pool.query('CREATE DATABASE ??', [name])

    try {
      const url = new URL(databaseUrl)
      url.pathname = `/${name}`
      await checks(url.href)
    } finally {
      await pool.query('DROP DATABASE IF EXISTS ??', [name])
    }
  } finally {
    await close()
  }
}

/**
 * Starts the server with the given SITE_ENV (or none), database and, unless `smtp` is false,
 * made-up mail settings, runs the checks and always stops the server again. The checks get the
 * server and a function that returns what the server has written to its log so far.
 */
async function withServer({ database, siteEnv, smtp = true }, checks) {
  // The gate of acceptance is off: the checks read the pages as a visitor of production does.
  // e2e/gate.spec.ts checks the gate itself.
  const env = { ...process.env, ACCESS_GATE: 'off', DATABASE_URL: database, HOSTNAME: '127.0.0.1', PORT: port }
  delete env['SITE_ENV']

  // Fans needs no setting, so the checks run without any FANS_ line, whatever this shell has.
  for (const name of Object.keys(env)) {
    if (name.startsWith('FANS_')) {
      delete env[name]
    }
  }

  // Acceptance and production don't start without the settings of the mail server.
  for (const name of Object.keys(smtpSettings)) {
    delete env[name]
  }

  if (smtp) {
    Object.assign(env, smtpSettings)
  }

  if (siteEnv !== undefined) {
    env['SITE_ENV'] = siteEnv
  }

  const server = spawn('node', [serverFile], { env, stdio: ['ignore', 'pipe', 'pipe'] })
  let output = ''
  server.stdout.on('data', (chunk) => (output += chunk))
  server.stderr.on('data', (chunk) => (output += chunk))

  try {
    await checks(server, () => output)
  } catch (error) {
    console.error(output)
    throw error
  } finally {
    // Wait until the port is free again, because the next run uses the same one.
    if (server.exitCode === null) {
      server.kill()
      await once(server, 'exit')
    }
  }
}

// On acceptance the site makes the tables in an empty database and puts the real sources from
// the seed in them, before it answers. The test sources are only for local development and the
// tests (see docs/acceptatieomgeving.md).
await withEmptyDatabase((database) =>
  withServer({ database, siteEnv: 'acceptance' }, async (server, log) => {
    await waitUntilUp(server)
    assert.match(log(), /The database is up to date, with the real sources from the seed\./)
    // Before the first page is asked for: the site keeps our places for five minutes, and the
    // check of the anchors asks for the matches page long before the checks of its content.
    await addEarlierStandings(database)
    // Also before the first page: the card Resultaten per hoofdtrainer on Historie counts these
    // matches of earlier seasons, and the site keeps that for five minutes too.
    await addTestdorpMeetings(database)
    // And the pages of the squads, which the credits keep for five minutes (#2168).
    await addSquadPage(database)

    const home = await fetch(origin)
    const html = await home.text()
    assert.equal(home.status, 200)
    assert.match(html, /<html data-scroll-behavior="smooth" lang="nl"/)
    assert.equal(home.headers.get('x-powered-by'), null)

    // A page is made on each request and sends nothing for a cache between the server and the
    // visitor (#799). The files of /_next/static have a name from their content, so a year and
    // immutable. The admin is `no-store` (checked with the admin pages below).
    for (const path of ['/', '/nieuws', '/wedstrijden', '/spelers', '/bronnen']) {
      const cacheControl = (await fetch(`${origin}${path}`)).headers.get('cache-control') ?? ''

      assert.doesNotMatch(cacheControl, /s-maxage|stale-while-revalidate|stale-if-error/, `${path}: ${cacheControl}`)
      assert.match(cacheControl, /no-store|no-cache|max-age=0/, `${path} is cached: ${cacheControl}`)
      assert.doesNotMatch(cacheControl, /(?:^|,\s*)public(?:,|$)/, `${path} may be kept by a station: ${cacheControl}`)
    }

    for (const pattern of [
      /\/_next\/static\/[^"')]+\.js/,
      /\/_next\/static\/[^"')]+\.css/,
      /\/_next\/static\/media\/[^"')]+\.woff2/,
    ]) {
      const file = pattern.exec(html)?.[0]

      assert.ok(file, `the homepage has no file for ${pattern}`)
      assert.equal(
        (await fetch(`${origin}${file}`)).headers.get('cache-control'),
        'public, max-age=31536000, immutable',
        file,
      )
    }

    // The homepage reads the items from the database, and the seed has none. So it says there
    // is no news yet.
    assert.match(html, /<h1[^>]*>sc Heerenveen Fansite<\/h1>/)
    assert.match(html, /<h2[^>]*>Laatste nieuws<\/h2>/)
    assert.match(html, /We hebben nog geen nieuws gevonden\. Kijk straks nog eens\./)
    // With no headlines there is no count line, and the link to the archive has its new name.
    assert.doesNotMatch(html, /artikelen? over de laatste/)
    assert.match(html, /<a href="\/nieuws">Al het <span class="hf-icon-word">nieuw<span class="hf-icon-tail">s<svg/)
    assert.doesNotMatch(html, /Alle nieuws/)
    // The homepage has no text about the sources; the footer links to them.
    assert.doesNotMatch(html, /Welke media we volgen/)
    assert.match(html, /<footer[^>]*>.*<a[^>]*href="\/bronnen"[^>]*>Bronnen<\/a>.*<\/footer>/s)
    assert.doesNotMatch(html, /Binnenkort meer/)
    assert.match(html, /<footer[^>]*>.*href="\/updates">Updates<\/a>.*<\/footer>/s)

    const asset = html.match(/\/_next\/static\/[^"'\\]+\.(?:css|js)/)?.[0]
    assert.ok(asset, 'the page links to no static file')

    const robots = await fetch(`${origin}/robots.txt`)
    const robotsText = await robots.text()
    assert.doesNotMatch(robotsText, /^Disallow: \/$/m, 'a crawler has to fetch a page to see noindex')
    assert.doesNotMatch(robotsText, /^Sitemap:/im, 'acceptance is not to be found, so it points to no sitemap')
    await checkAdmin()

    // Each page has its description, canonical URL and Open Graph tags with the address of
    // acceptance, and the picture for shared links is a file of the site itself.
    for (const { path } of pages) {
      const response = await fetch(origin + path)
      assert.equal(response.status, 200, path)
      await checkMetaTags(path, await response.text(), 'https://acc.sc.heerenveen.org')
    }

    const sitemap = await checkSitemap('https://acc.sc.heerenveen.org', { clubs: true })
    const shareImageResponse = await checkShareImage()

    // Every page points to the manifest and the icons, and the site serves them itself. No
    // public page mentions the admin outside the footer: the item Beheer in the main menu comes
    // from a mark in the browser (src/admin-marker.ts), so the HTML is the same for every
    // visitor. The footer has a plain link to the login page (#938), as its last item.
    for (const { path } of pages) {
      const pageHtml = await (await fetch(origin + path)).text()

      checkIconTags(path, pageHtml)
      // The main menu has Beheer for everyone, hidden until the browser of an editor shows it
      // (see src/SiteNavigation.tsx); nothing else mentions the admin.
      assert.doesNotMatch(
        pageHtml
          .replace(/<footer.*<\/footer>/s, '')
          .replace(/<script.*?<\/script>/gs, '')
          .replace(/<li class="hf-navigation-restricted"[^>]*><a [^>]*href="\/beheer"[^>]*>Beheer<\/a><\/li>/, ''),
        /\/beheer|Beheer/,
        `${path} mentions the admin`,
      )
      assert.match(pageHtml, /<footer.*href="\/beheer\/inloggen"[^>]*>Beheer<\/a>/s, `${path} has no link to Beheer`)
    }

    const iconResponses = await checkIcons()

    // The sources page reads the register, so the database driver must be in the folder too,
    // and the real sources must be in it, without the test sources.
    const sources = await fetch(`${origin}/bronnen`)
    const sourcesHtml = await sources.text()
    assert.equal(sources.status, 200)
    assert.match(sourcesHtml, /<h1[^>]*>Onze bronnen<\/h1>/)
    assert.match(sourcesHtml.replaceAll(/<[^>]*>/g, ''), /Leeuwarder Courant/)
    assert.match(sourcesHtml, /<h2[^>]*id="wedstrijden-en-spelers">/)
    assert.doesNotMatch(sourcesHtml, /Testkrant|Uitgezette testbron/)

    // The podcast page reads the episodes, and the seed has none, so there is no filter. A
    // podcast, several podcasts or a page that doesn't exist is a 404, and so is a podcast
    // given twice.
    const podcastPage = await fetch(`${origin}/nieuws/podcasts`)
    const podcastHtml = await podcastPage.text()
    assert.equal(podcastPage.status, 200)
    assert.match(podcastHtml, /<h1[^>]*>Podcasts<\/h1>/)
    assert.match(podcastHtml, /We hebben nog geen podcastafleveringen gevonden\./)
    assert.doesNotMatch(podcastHtml, /<fieldset|type="checkbox"/)
    assert.equal((await fetch(`${origin}/nieuws/podcasts?podcast=bestaat-niet`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws/podcasts?podcast=bestaat-niet&podcast=omroep-abe`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws/podcasts?podcast=omroep-abe&podcast=omroep-abe`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws/podcasts?pagina=2`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws/podcasts?pagina=0`)).status, 404)
    // The old addresses of the podcasts and the search are gone, without a redirect.
    assert.equal((await fetch(`${origin}/podcasts`, { redirect: 'manual' })).status, 404)
    assert.equal((await fetch(`${origin}/zoeken`, { redirect: 'manual' })).status, 404)
    // The overview of the articles: one page without an article, and no page after it.
    const editorsPage = await fetch(`${origin}/redactie`)

    assert.equal(editorsPage.status, 200)
    assert.match(await editorsPage.text(), /<h1 class="hf-heading-1">Redactie<\/h1>/)
    assert.equal((await fetch(`${origin}/redactie?pagina=2`)).status, 404)

    // The news page reads the headlines, and the seed has none, so there is no filter. It has
    // no card with the podcasts and none with matches. A source, several sources or a page
    // that doesn't exist is a 404, and so is a source given twice.
    const archivePage = await fetch(`${origin}/nieuws`)
    const archiveHtml = await archivePage.text()
    assert.equal(archivePage.status, 200)
    assert.match(archiveHtml, /<h1[^>]*>Nieuws<\/h1>/)
    assert.match(archiveHtml, /We hebben nog geen nieuws gevonden\./)
    assert.doesNotMatch(archiveHtml, /<fieldset|type="checkbox"/)
    assert.doesNotMatch(archiveHtml, /Podcasts<\/h2>|Wedstrijden<\/h2>|Stand<\/h2>|Nieuwste discussies/)
    assert.match(html, /<a href="\/nieuws">Al het <span class="hf-icon-word">nieuw<span class="hf-icon-tail">s</)
    assert.equal((await fetch(`${origin}/nieuws?bron=leeuwarder-courant`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws?bron=bestaat-niet`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws?bron=leeuwarder-courant&bron=nos`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws?bron=nos&bron=nos`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws?pagina=2`)).status, 404)
    assert.equal((await fetch(`${origin}/nieuws?pagina=0`)).status, 404)

    // The matches page shows the made-up matches and table of the seed, with the credit for
    // Wikipedia under them, and a link under the table and the results to the theme page
    // Seizoen. The homepage has the two blocks, above the forum and the podcasts.
    const matchesPage = await fetch(`${origin}/wedstrijden`)
    const matchesHtml = await matchesPage.text()
    assert.equal(matchesPage.status, 200)
    assert.match(matchesHtml, /<h1[^>]*>Wedstrijden<\/h1>/)
    // Wedstrijden has the bar of its sub-pages under the menu, with Tegenstanders and none of
    // them current.
    assert.match(
      matchesHtml,
      /<a aria-current="page" class="hf-navigation-link" href="\/wedstrijden">Wedstrijden<\/a><div class="hf-navigation-bar">.*?<a class="hf-navigation-sublink" href="\/tegenstanders">Tegenstanders<\/a>/s,
    )
    // The head coaches are on Verloop and Historie alone (#2704).
    assert.doesNotMatch(matchesHtml, /hoofdtrainer/i)
    // The main menu is its own nav right after the header, and the bar with a link to each card
    // comes after it, outside the main; none on the home.
    assert.match(
      matchesHtml,
      /<\/header><nav aria-label="Hoofdmenu" class="hf-navigation hf-navigation-header hf-navigation-reveals">/,
    )
    assert.doesNotMatch(matchesHtml.slice(0, matchesHtml.indexOf('</header>')), /<nav/)
    assert.match(
      matchesHtml,
      /<\/header><nav aria-label="Hoofdmenu".*?<\/nav><nav aria-labelledby="([^"]+)" class="hf-page-shortcuts"><span class="hf-page-shortcuts-label" id="\1">Op deze pagina:<\/span>.*<\/nav><div class="hf-page-body"><main/s,
    )
    assert.deepEqual(
      [...matchesHtml.matchAll(/class="hf-page-shortcuts-link" href="(#[^"]+)">/g)].map(([, href]) => href),
      ['#programma', '#uitslagen', '#uitslagen-knvb-beker', '#uitslagen-play-offs', '#stand'],
    )
    // The card with our place per round moved to the theme page Verloop (#1816), and the card
    // with our place in every season is on Historie: none of them is left on this one.
    assert.doesNotMatch(matchesHtml, /verloop-op-de-ranglijst|onze-plek-door-de-jaren/)
    // The card with how often each score was played is on Resultaten.
    assert.doesNotMatch(matchesHtml, /uitslagen-geteld/)
    // The home page has no bar of shortcuts and no bar of sub-pages, and no item of the menu is
    // current. The news page has the bar of Nieuws: the podcasts, the editors and the search.
    assert.doesNotMatch(html, /class="hf-page-shortcuts"|class="hf-navigation-bar"| aria-current="/)
    assert.match(html, /<nav aria-label="Hoofdmenu".*?<a class="hf-navigation-link" href="\/nieuws">Nieuws<\/a>/s)
    assert.match(
      archiveHtml,
      /<nav aria-label="Hoofdmenu".*?<a aria-current="page" class="hf-navigation-link" href="\/nieuws">Nieuws<\/a><div class="hf-navigation-bar">.*?href="\/nieuws\/podcasts">Podcasts<\/a>.*?href="\/redactie">Van de redactie<\/a>.*?href="\/nieuws\/zoeken">Zoeken<\/a>/s,
    )
    assert.doesNotMatch(archiveHtml, /Archief/)
    assert.match(matchesHtml, /Testdorp FC/)
    // The made-up current season has no card Verloop op de ranglijst, so no link to it (#2588).
    assert.doesNotMatch(matchesHtml, /Naar het verloop op de ranglijst/)
    assert.match(
      matchesHtml,
      /<a href="\/wedstrijden\/verloop#vorm">Het verloop van het <span class="hf-icon-word">seizoe<span class="hf-icon-tail">n</,
    )
    // The cards with figures are on the theme pages: none of them is left on this one.
    assert.doesNotMatch(matchesHtml, /id="(?:onze-plek-in-de-competitie|reeksen|doelpuntenmakers|records)"/)
    assert.match(matchesHtml, /<caption class="hf-visually-hidden">Stand op \d+ \w+ \d{4}<\/caption>/)
    // The seed has the results of every club, so the card Stand has the switch for the latest
    // five matches: the whole season is the current one, and the links end on the card.
    assert.match(
      matchesHtml,
      /<div aria-label="Welke stand"[^>]*role="group"[^>]*><a aria-current="page" href="\/wedstrijden#stand"[^>]*>.*?Hele seizoen.*?<a href="\/wedstrijden\?stand=laatste-5#stand"[^>]*>.*?Laatste 5/s,
    )
    const lastFiveHtml = await (await fetch(`${origin}/wedstrijden?stand=laatste-5`)).text()
    assert.match(
      lastFiveHtml,
      /<caption class="hf-visually-hidden">Stand over de laatste vijf wedstrijden op \d+ \w+ \d{4}<\/caption>/,
    )
    assert.match(lastFiveHtml, /<a aria-current="page" href="\/wedstrijden\?stand=laatste-5#stand"[^>]*>/)
    // sc Heerenveen won twice and drew once, so it is first with seven points, and Nepstad
    // Rangers lost both matches and is last.
    assert.deepEqual(
      [...lastFiveHtml.matchAll(/<td class="hf-numeric hf-rank">(\d)<\/td><th scope="row">([^<]+)/g)].map(
        ([, place, club]) => `${place} ${club}`,
      ),
      ['1 sc Heerenveen', '2 Demo Boys', '3 Proefstad SV', '4 Voorbeeld United', '5 Testdorp FC', '6 Nepstad Rangers'],
    )
    // The line of the scorers of a match writes each name whole, so the two are told apart.
    assert.match(matchesHtml, /Joris Testvoort/)
    assert.match(matchesHtml, /Bas Testvoort/)
    // A match line says neither "Thuis" nor "Uit", and the results are one card for each
    // competition with a result.
    assert.doesNotMatch(matchesHtml, /<span>(?:Thuis|Uit)<\/span>/)
    assert.match(matchesHtml, /<h2[^>]*id="uitslagen-knvb-beker">/)
    assert.match(matchesHtml, closedSourcesDisclosure)
    assert.doesNotMatch(matchesHtml, /action=history/)

    // A match that has not begun and has no record has the line with its clubs as the link to
    // the page of its Voorbeschouwing (#1316, #1332): the clubs with dashes, the news about the
    // opponent and the credit. Search engines do not index it, and the sitemap leaves it out.
    const previewAddress =
      /<a class="hf-match-link" href="(\/wedstrijden\/\d{4}-\d{2}\/[^"]+)">(?:(?!<\/a>).)*, voorbeschouwing<\/span><\/a>/s.exec(
        matchesHtml,
      )?.[1]

    assert.ok(previewAddress, 'a match that has not begun and has no record must link to its Voorbeschouwing')
    assert.doesNotMatch(matchesHtml, /hf-match-record|>Voorbeschouwing<\/a>|>Het verslag<\/a>/)

    const previewResponse = await fetch(origin + previewAddress)
    const previewHtml = await previewResponse.text()

    assert.equal(previewResponse.status, 200, previewAddress)
    assert.match(previewHtml, /<h1[^>]*class="[^"]*hf-visually-hidden[^"]*"[^>]*>[^<]*sc Heerenveen[^<]*<\/h1>/)
    assert.match(previewHtml, /class="hf-match-header-outcome">Voorbeschouwing</)
    assert.match(previewHtml, /Nog niet gespeeld: /)
    assert.match(previewHtml, /<meta name="robots" content="noindex/)
    await checkMatchShareImage(previewHtml, previewAddress)
    assertOneCredit(previewHtml, 'the preview of a match')
    assertCardShortcuts(previewHtml)
    // It is the first match to come with a kick-off, so the form of the Foarsizzing is open for
    // it, and nobody predicted it in this database: the card Foarsizzing invites the visitor to
    // be the first (#1906), with a link to the card of this match on the page of the game
    // (#1907).
    assert.match(previewHtml, /<h2[^>]*id="prognose-supporters"[^>]*>(?:(?!<\/h2>).)*Foarsizzing/s)
    assert.match(previewHtml, /Nog niemand voorspelde deze wedstrijd\./)

    assert.match(
      previewHtml,
      /<a [^>]*href="\/fans\/foarsizzing#wedstrijd-\d+"[^>]*>Voorspel als (?:<span class="hf-icon-word">eerst<span class="hf-icon-tail">e|eerste)/,
    )
    // The page of a match has the bar of Wedstrijden under the menu, as the page of its season
    // has, with no current sub-page and the theme pages of its season (#1320). The match is of
    // the current season, whose pages have the plain addresses.
    assert.match(
      previewHtml,
      /<a aria-current="page" class="hf-navigation-link" href="\/wedstrijden">Wedstrijden<\/a><div class="hf-navigation-bar">.*?<a class="hf-navigation-sublink" href="\/wedstrijden\/resultaten">Resultaten<\/a>.*?<a class="hf-navigation-sublink" href="\/tegenstanders">Tegenstanders<\/a>/s,
    )
    assert.doesNotMatch(previewHtml, /<a aria-current="page" class="hf-navigation-sublink"/)
    assert.doesNotMatch(previewHtml, /Eindstand|Tussenstand/)
    assert.doesNotMatch(await (await fetch(`${origin}/sitemap.xml`)).text(), new RegExp(previewAddress))

    // The made-up matches of the old fansite: a season in the Eerste divisie shows its card
    // first, a played match without a time shows the day alone, and there is no credit:
    // the matches are ours, and Wikipedia has nothing of that season.
    const oldSeasonHtml = await (await fetch(`${origin}/wedstrijden/1992-93`)).text()
    assert.match(oldSeasonHtml, /<h2[^>]*id="uitslagen-eerste-divisie">/)
    assert.match(oldSeasonHtml, /content="[^"]*met de bron erbij: de sc Heerenveen Fansite\./)
    assert.match(oldSeasonHtml, /<time dateTime="1992-11-21">21 nov 1992<\/time>/)
    assert.doesNotMatch(oldSeasonHtml, /1992-11-21T|tijd nog niet|weekend/i)
    assert.doesNotMatch(oldSeasonHtml, /Bron: |hf-sources-disclosure|hf-archive-credit/)

    // A match of the old fansite with a kick-off is a played match: it shows the day too.
    const uefaSeasonHtml = await (await fetch(`${origin}/wedstrijden/2004-05`)).text()
    assert.match(uefaSeasonHtml, /<h2[^>]*id="uitslagen-uefa-cup">/)
    assert.match(uefaSeasonHtml, /<time dateTime="2004-09-16">16 sep 2004<\/time>/)
    assert.doesNotMatch(uefaSeasonHtml, /Bron: sc Heerenveen Fansite/)
    assert.match(html, /id="uitslag-en-programma">Wedstrijden<\/h2>/)
    assert.match(html, /<a href="\/wedstrijden#stand">De volledige /)
    // One credit for the two cards, under the table: the card Wedstrijden has none of its own.
    assert.match(html, /<p class="hf-meta hf-sources-disclosure">Wedstrijden en stand: Wikipedia/)
    assert.doesNotMatch(
      html.slice(html.indexOf('id="uitslag-en-programma"'), html.indexOf('id="stand-kort"')),
      /hf-sources-disclosure/,
    )

    // The theme page Resultaten (#1814): the theme as the heading, the choices beside it, four
    // key figures and five cards of level 2, the last with a link (#1818), so with the bar "Op
    // deze pagina".
    const resultsPage = await fetch(`${origin}/wedstrijden/resultaten`)
    const resultsHtml = await resultsPage.text()
    assert.equal(resultsPage.status, 200)
    assert.match(resultsHtml, /<title>Resultaten \d{4}\/\d{2}[^<]*<\/title>/)
    assert.match(resultsHtml, /<h1 class="hf-heading-1">Resultaten<\/h1><\/div><div class="hf-page-toolbar"/)
    assert.deepEqual(
      [...resultsHtml.matchAll(/<h([23])[^>]*? id="([^"]+)"/g)].map(([, level, id]) => `${level} ${id}`),
      ['2 uitslagen-geteld', '2 hoe-de-wedstrijden-verlopen', '2 speelmoment', '2 thuis-en-uit', '2 tegen-wie'],
    )
    assert.deepEqual(
      [...resultsHtml.matchAll(/<span class="hf-key-figure-label">([^<]+)<\/span>/g)].map(([, label]) => label),
      ['wedstrijden', 'gewonnen, gelijk, verloren', 'punten per wedstrijd', 'doelsaldo'],
    )
    assertCardShortcuts(resultsHtml)
    // The line under the key figures puts the season next to all seasons, with the way there,
    // and follows the choice of competition (#1818).
    const sinceLineOf = (html) =>
      /<\/ul><p>(Sinds \d{4}\/\d{2}: [^<]+)<a href="([^"]+)">Toon alle seizoenen<\/a><\/p>/.exec(html)?.slice(1)
    const [resultsLine, resultsLink] = sinceLineOf(resultsHtml) ?? []
    assert.match(resultsLine ?? '', /: \d+–\d+–\d+ in \d+ wedstrijden\. $/)
    assert.equal(resultsLink, '/wedstrijden/resultaten/alle')
    // The card with a link that ends the side column: the way to Tegenstanders.
    const linkCardOf = (html, id) =>
      new RegExp(`<section [^>]*aria-labelledby="${id}">.*?</section>`, 's')
        .exec(html)?.[0]
        .replaceAll(/<svg.*?<\/svg>/gs, '') ?? ''
    const wayOf = (html, id) => {
      const card = linkCardOf(html, id)

      return [/<a [^>]*href="([^"]+)"/.exec(card)?.[1], card.replaceAll(/<[^>]*>/g, '')]
    }
    assert.deepEqual(wayOf(resultsHtml, 'tegen-wie'), [
      '/tegenstanders',
      'Tegen wie?Het makkelijkst, het moeilijkst en elke club apart.Naar Tegenstanders',
    ])
    // The menu has Wedstrijden as the item that holds the page, and the bar under it has the
    // ten links in their order, with Resultaten as the current sub-page (#1817).
    assert.match(resultsHtml, /<a aria-current="true" class="hf-navigation-link" href="\/wedstrijden">Wedstrijden<\/a>/)
    // While the browser does not know who looks, the HTML has the bar twice: inside its item
    // and after the row of the menu (see `reveal` of Navigation). A visitor sees the first.
    const barOf = (html) =>
      [
        ...html
          .replace(/(<\/script><\/div>)<div class="hf-navigation-bar">.*?(<\/nav>)/s, '$1$2')
          .matchAll(/<a (aria-current="page" )?class="hf-navigation-sublink" href="([^"]*)">([^<]*)<\/a>/g),
      ].map(([, current, href, label]) => `${label} ${href}${current ? ' (current)' : ''}`)
    assert.deepEqual(barOf(resultsHtml), [
      'Verloop /wedstrijden/verloop',
      'Resultaten /wedstrijden/resultaten (current)',
      'Doelpunten /wedstrijden/doelpunten',
      'Records /wedstrijden/records',
      'Historie /wedstrijden/historie',
      'Beker /wedstrijden/beker',
      'Europa /wedstrijden/europa',
      'Rondom /wedstrijden/rondom',
      'Tegenstanders /tegenstanders',
      'Zoeken /wedstrijden/zoeken',
    ])
    // Spelers is an item of the menu of its own after Wedstrijden.
    assert.match(
      resultsHtml,
      /href="\/wedstrijden">Wedstrijden<\/a>.*?<\/li><li role="listitem"><a class="hf-navigation-link" href="\/spelers">Spelers<\/a>/s,
    )
    assert.match(resultsHtml, /<form [^>]*action="\/wedstrijden\/resultaten\/kies"/)
    assert.match(
      resultsHtml,
      /<div aria-label="Welke wedstrijden"[^>]*>.*?href="\/wedstrijden\/resultaten\?competitie=beker"/s,
    )
    assert.doesNotMatch(resultsHtml, /Grootste zege/)
    assert.match(resultsHtml, closedSourcesDisclosure)
    assert.doesNotMatch(resultsHtml, /action=history/)
    // The seed has played cup and play-offs matches, so the page has the switch between all the
    // matches, the Eredivisie, the play-offs and the cup, with all the matches chosen.
    assert.match(
      resultsHtml,
      /<div aria-label="Welke wedstrijden" class="hf-segmented-control hf-size-small" role="group"><a aria-current="page" href="\/wedstrijden\/resultaten"><span class="hf-segmented-label" data-label="Alles">Alles<\/span><\/a><a href="\/wedstrijden\/resultaten\?competitie=eredivisie"><span class="hf-segmented-label" data-label="Eredivisie">Eredivisie<\/span><\/a><a href="\/wedstrijden\/resultaten\?competitie=play-offs"><span class="hf-segmented-label" data-label="Play-offs">Play-offs<\/span><\/a><a href="\/wedstrijden\/resultaten\?competitie=beker"><span class="hf-segmented-label" data-label="Beker">Beker<\/span><\/a><\/div>/,
    )
    const leagueResponse = await fetch(`${origin}/wedstrijden/resultaten?competitie=eredivisie`)
    const leagueHtml = await leagueResponse.text()
    assert.equal(leagueResponse.status, 200)
    assert.match(
      leagueHtml,
      /<a href="\/wedstrijden\/resultaten"><span class="hf-segmented-label" data-label="Alles">Alles<\/span><\/a><a aria-current="page" href="\/wedstrijden\/resultaten\?competitie=eredivisie"><span class="hf-segmented-label" data-label="Eredivisie">Eredivisie<\/span><\/a>/,
    )
    assert.equal((await fetch(`${origin}/wedstrijden/resultaten?competitie=beker`)).status, 200)
    // The bar under the menu keeps the choice in the links to the pages that have one, and the
    // items of the menu itself keep no choice.
    assert.deepEqual(barOf(leagueHtml), [
      'Verloop /wedstrijden/verloop',
      'Resultaten /wedstrijden/resultaten?competitie=eredivisie (current)',
      'Doelpunten /wedstrijden/doelpunten?competitie=eredivisie',
      'Records /wedstrijden/records?competitie=eredivisie',
      'Historie /wedstrijden/historie?competitie=eredivisie',
      'Beker /wedstrijden/beker',
      'Europa /wedstrijden/europa',
      'Rondom /wedstrijden/rondom?competitie=eredivisie',
      'Tegenstanders /tegenstanders?competitie=eredivisie',
      'Zoeken /wedstrijden/zoeken',
    ])
    assert.match(leagueHtml, /<a class="hf-navigation-link" href="\/spelers">Spelers<\/a>/)
    // The cup gives no points: all the matches have no row with points and the Eredivisie has
    // one.
    assert.doesNotMatch(resultsHtml, /<th scope="row">Punten<\/th>/)
    assert.match(leagueHtml, /<th scope="row">Punten<\/th>/)
    // The card of home and away: the table with a column for each.
    assert.match(
      resultsHtml,
      /<h2[^>]*id="thuis-en-uit">(?:<span class="hf-heading-target">.*?<\/span>)?<a class="hf-heading-link" href="#thuis-en-uit">Thuis en /,
    )
    assert.match(
      resultsHtml,
      /<caption class="hf-visually-hidden">De uitslagen van sc Heerenveen thuis en uit dit seizoen<\/caption>/,
    )
    // Its columns are the house and the bus, with the word for a screen reader.
    assert.match(
      resultsHtml,
      /<th class="hf-numeric" scope="col"><span title="Thuis"><svg .*?<\/svg><span class="hf-visually-hidden">thuis<\/span><\/span><\/th><th class="hf-numeric" scope="col"><span title="Uit"><svg .*?<\/svg><span class="hf-visually-hidden">uit<\/span>/,
    )
    // How often each score was played: the bar of the matches won, drawn and lost (hidden from
    // a screen reader, which gets the sentence), and a table for each outcome, with the count
    // in its caption. A score is a link to the search of matches when it finds some, with where
    // it goes and the outcome said after it.
    assert.match(
      resultsHtml,
      /<h2[^>]*id="uitslagen-geteld">.*?Uitslagen getel.*?<\/h2>(?:(?!<\/section>).)*?<div aria-hidden="true" class="hf-split-bar hf-split-bar-numbers hf-split-bar-lettered">.*?<div class="hf-data-table-group hf-data-table-group-fit"[^>]*>.*?<caption class="hf-visually-hidden">Winst, \d+ keer<\/caption>.*?<th scope="row">(?:<a href="\/wedstrijden\/zoeken\?[^"]*">\d+–\d+<span class="hf-visually-hidden">, toon de [^<]*, winst<\/span><\/a>|\d+–\d+<span class="hf-visually-hidden">, winst<\/span>)<\/th>/s,
    )
    // The card Speelmoment (#1822, #2155, #2700): the server sends the table of the days, with
    // a row for each day we played and the day as the header of its row. Its controls only keep
    // their place until the page is live (#2747).
    assert.match(
      resultsHtml,
      /<h2[^>]*id="speelmoment">.*?<caption class="hf-visually-hidden">De uitslagen van sc Heerenveen per dag van de week dit seizoen<\/caption>.*?<th scope="row"><span class="hf-data-table-whole"><span class="hf-data-table-row-long">(?:Maandag|Dinsdag|Woensdag|Donderdag|Vrijdag|Zaterdag|Zondag)<\/span><span aria-hidden="true" class="hf-data-table-row-short">(?:ma|di|wo|do|vr|za|zo)<\/span><\/span><\/th>/s,
    )
    // How the matches go: two tables, the two sentences, and what they are based on. With
    // the Eredivisie alone, the two made-up league matches are both won after scoring first and
    // leading at half-time.
    assert.match(leagueHtml, /<caption class="hf-visually-hidden">Wat er gebeurt na het eerste doelpunt<\/caption>/)
    assert.match(leagueHtml, /<caption class="hf-visually-hidden">Wat er gebeurt na de stand bij rust<\/caption>/)
    assert.match(leagueHtml, /<th scope="row">Wij<\/th><td[^>]*>2<\/td><td[^>]*>2<\/td>/)
    assert.match(leagueHtml, /Na een achterstand wonnen we nog geen wedstrijd\./)
    assert.match(
      leagueHtml,
      /id="hoe-de-wedstrijden-verlopen".*?Telt de gespeelde wedstrijden met een uitslag in de Eredivisie\.<\/p>/s,
    )
    assert.match(leagueHtml, /<div class="hf-data-table-beside">/)
    assert.match(leagueHtml, /<th scope="row">Wij<\/th>.*?<th scope="row">Zij<\/th>/s)
    const allResultsPage = await fetch(`${origin}/wedstrijden/resultaten/alle?competitie=eredivisie`)
    const allResultsHtml = await allResultsPage.text()
    assert.equal(allResultsPage.status, 200)
    // All seasons have no line that leads to all seasons, and the card keeps the choice.
    assert.doesNotMatch(allResultsHtml, /Toon alle seizoenen/)
    assert.equal(wayOf(allResultsHtml, 'tegen-wie')[0], '/tegenstanders?competitie=eredivisie')
    assert.match(allResultsHtml, /<title>Resultaten sinds 1990\/91[^<]*<\/title>/)
    assert.match(allResultsHtml, /<option[^>]*value="alle"[^>]*selected=""[^>]*>Alle seizoenen<\/option>/)
    // The made-up seasons have matches of the Eredivisie and of the Eerste divisie, so the
    // league is "de competitie".
    assert.match(allResultsHtml, /in de competitie sinds \d{4}\/\d{2}/)
    assert.doesNotMatch(allResultsHtml, /Langste reeks zonder nederlaag/)
    assert.match(
      await (await fetch(`${origin}/wedstrijden/resultaten/alle`)).text(),
      /wedstrijden<\/span><span class="hf-key-figure-stop">, <\/span><span class="hf-meta hf-key-figure-note">gespeeld in alle competities sinds /,
    )
    const pickedResults = await fetch(`${origin}/wedstrijden/resultaten/kies?seizoen=alle&competitie=eredivisie`, {
      redirect: 'manual',
    })
    assert.equal(pickedResults.status, 303)
    assert.equal(pickedResults.headers.get('location'), '/wedstrijden/resultaten/alle?competitie=eredivisie')
    assert.equal((await fetch(`${origin}/wedstrijden/resultaten?competitie=onzin`)).status, 404)
    // The theme pages Doelpunten and Rondom (#1815): the theme as the heading, the choices
    // beside it, three key figures and the cards of level 2, with the bar "Op deze pagina" from
    // five of them,
    // and their own link in the bar of Wedstrijden as the current one.
    for (const { cards, figures, theme, title } of [
      {
        cards: [
          'doelpunten-per-kwartier',
          'doelpunten-in-een-wedstrijd',
          'per-linie',
          'de-nul-gehouden',
          'strafschoppen',
          'wie-scoorden',
        ],
        figures: ['doelpunten', 'doelpunten per wedstrijd', 'keer de nul gehouden'],
        theme: 'doelpunten',
        title: 'Doelpunten',
      },
      {
        cards: ['toeschouwers', 'scheidsrechters-in-nederland'],
        figures: ['scheidsrechters', 'toeschouwers', 'het meest thuis'],
        theme: 'rondom',
        title: 'Rondom',
      },
    ]) {
      const themePage = await fetch(`${origin}/wedstrijden/${theme}`)
      const themeHtml = await themePage.text()
      assert.equal(themePage.status, 200)
      assert.match(themeHtml, new RegExp(`<title>${title} \\d{4}/\\d{2}[^<]*</title>`))
      assert.match(themeHtml, new RegExp(`<h1 class="hf-heading-1">${title}</h1></div><div class="hf-page-toolbar"`))
      assert.deepEqual(
        [...themeHtml.matchAll(/<h([23])[^>]*? id="([^"]+)"/g)].map(([, level, id]) => `${level} ${id}`),
        cards.map((id) => `2 ${id}`),
      )
      assert.deepEqual(
        [...themeHtml.matchAll(/<span class="hf-key-figure-label">([^<]+)<\/span>/g)].map(([, label]) => label),
        figures,
      )
      assertCardShortcuts(themeHtml)
      assert.ok(barOf(themeHtml).includes(`${title} /wedstrijden/${theme} (current)`))
      assert.match(themeHtml, new RegExp(`<form [^>]*action="/wedstrijden/${theme}/kies"`))
      assert.match(
        themeHtml,
        new RegExp(`<div aria-label="Welke wedstrijden"[^>]*>.*?href="/wedstrijden/${theme}\\?competitie=beker"`, 's'),
      )
      assert.match(themeHtml, closedSourcesDisclosure)
      const allThemeResponse = await fetch(`${origin}/wedstrijden/${theme}/alle?competitie=eredivisie`)
      const allThemeHtml = await allThemeResponse.text()
      assert.equal(allThemeResponse.status, 200)
      assert.match(allThemeHtml, new RegExp(`<title>${title} sinds 1990/91[^<]*</title>`))
      assert.match(allThemeHtml, /<option[^>]*value="alle"[^>]*selected=""[^>]*>Alle seizoenen<\/option>/)
      assert.match(allThemeHtml, /in de competitie sinds \d{4}\/\d{2}/)
      const pickedTheme = await fetch(`${origin}/wedstrijden/${theme}/kies?seizoen=alle&competitie=eredivisie`, {
        redirect: 'manual',
      })
      assert.equal(pickedTheme.status, 303)
      assert.equal(pickedTheme.headers.get('location'), `/wedstrijden/${theme}/alle?competitie=eredivisie`)
      assert.equal((await fetch(`${origin}/wedstrijden/${theme}?competitie=onzin`)).status, 404)
    }
    const goalsHtml = await (await fetch(`${origin}/wedstrijden/doelpunten`)).text()
    assert.deepEqual(wayOf(goalsHtml, 'wie-scoorden')[0], '/spelers/doelpunten#doelpuntenmakers')
    assert.match(wayOf(goalsHtml, 'wie-scoorden')[1], /Naar de doelpuntenmakers$/)
    assert.match(
      goalsHtml,
      /Een gemiste strafschop kennen we alleen als Wikipedia of de wedstrijdgegevens hem noemen\./,
    )
    // Doelpunten in een wedstrijd (#1823): the chart with two bars on each of five places, and
    // its table with the same two squares in the headers as the legend.
    const inAMatch = /id="doelpunten-in-een-wedstrijd".*?<\/section>/s.exec(goalsHtml)?.[0] ?? ''
    assert.equal(inAMatch.match(/hf-bar-chart-slot-pair/g)?.length, 5)
    assert.match(inAMatch, /<div class="hf-bar-chart-with-table">/)
    assert.match(inAMatch, /hielden we de nul\.|We hielden niet één keer de nul\./)
    assert.equal(inAMatch.match(/<th[^>]*scope="col"[^>]*><span[^>]*hf-bar-chart-swatch/g)?.length, 2)
    // The made-up cup match has a goal without a minute, so the whole match is left out of the
    // quarters and the card says so.
    const quarters = /id="doelpunten-per-kwartier".*?<\/section>/s.exec(goalsHtml)?.[0] ?? ''
    // Two bars on each of six quarters, above the two tables (#2616).
    assert.equal(quarters.match(/hf-bar-chart-slot-pair/g)?.length, 6)
    assert.equal(quarters.match(/<table/g)?.length, 2)
    assert.match(quarters, /Na de 80e minuut/)
    assert.match(quarters, /Van 1 van de \d+ wedstrijden kennen we de minuten van de doelpunten niet\./)
    assert.match(
      goalsHtml,
      /<h2[^>]*id="doelpunten-per-kwartier">(?:<span class="hf-heading-target">.*?<\/span>)?<a class="hf-heading-link" href="#doelpunten-per-kwartier">Doelpunten per kwartie/,
    )
    for (const half of [
      'de eerste helft, van minuut 1 tot en met 45',
      'de tweede helft, van minuut 46 tot en met 90',
    ]) {
      assert.ok(
        quarters.includes(`>Doelpunten van sc Heerenveen en van de tegenstanders per kwartier, ${half}</caption>`),
      )
    }
    // The card Doelpuntenmakers is on the figures of the players alone (#774): no heading, no
    // anchor and no link to it on this page.
    assert.doesNotMatch(
      goalsHtml,
      /id="(?:doelpuntenmakers|topscorers)"|Alle <span class="hf-icon-word">doelpuntenmaker<span class="hf-icon-tail">s/,
    )
    // Formaties moved from Rondom to Speeltijd of Spelers (#2704).
    assert.doesNotMatch(await (await fetch(`${origin}/wedstrijden/rondom`)).text(), /id="formaties"/)
    // Rondom of all seasons has the line of the average attendance per season with its table
    // (#1820), its sentences and the top of the referees, and no Formaties.
    const allAroundHtml = await (await fetch(`${origin}/wedstrijden/rondom/alle`)).text()
    assert.match(allAroundHtml, /class="hf-bar-chart-trend"/)
    assert.match(allAroundHtml, /Gemiddeld aantal toeschouwers per thuiswedstrijd, per seizoen\./)
    assert.match(allAroundHtml, /<summary>Per seizoen/)
    assert.match(allAroundHtml, /Het meest: /)
    assert.doesNotMatch(allAroundHtml, /id="formaties"/)
    // The list page of the referees in the Netherlands (#2244): over all seasons, with a way
    // back to the card and the bar of the page of all seasons, without a choice of competition.
    const dutchRefereesPage = await fetch(`${origin}/wedstrijden/rondom/scheidsrechters/nederland`)
    const dutchRefereesHtml = await dutchRefereesPage.text()
    assert.equal(dutchRefereesPage.status, 200)
    assert.deepEqual(dutchRefereesHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Scheidsrechters in Nederland sinds 1990/91</h1>',
    ])
    assert.match(dutchRefereesHtml, /href="\/wedstrijden\/rondom\/alle#scheidsrechters-in-nederland"/)
    assert.deepEqual(barOf(dutchRefereesHtml), barOf(allAroundHtml))
    assert.doesNotMatch(dutchRefereesHtml, /<h2/)
    // The address of the list of every referee is gone, without a redirect.
    assert.equal((await fetch(`${origin}/wedstrijden/rondom/scheidsrechters`, { redirect: 'manual' })).status, 404)
    // The list page of the referees in Europa (#2243): the seed has a UEFA Cup match with one.
    const europeRefereesPage = await fetch(`${origin}/wedstrijden/rondom/scheidsrechters/europa`)
    const europeRefereesHtml = await europeRefereesPage.text()
    assert.equal(europeRefereesPage.status, 200)
    assert.deepEqual(europeRefereesHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Scheidsrechters in Europa sinds 1990/91</h1>',
    ])
    assert.match(europeRefereesHtml, /href="\/wedstrijden\/rondom\/alle#scheidsrechters-in-europa"/)
    assert.match(europeRefereesHtml, /Schotland, /)
    assert.match(europeRefereesHtml, /class="hf-referee-list-match[ "]/)
    assert.deepEqual(barOf(europeRefereesHtml), barOf(allAroundHtml))
    // The card Stadions (#2245): Voorbeeld United was visited twice in the league, so the
    // stadium of the seed is on Rondom of all seasons, without a link on its row, and on its
    // list page, with a way back to the card and the bar of the page of all seasons.
    assert.match(allAroundHtml, /<h2[^>]*id="stadions"/)
    assert.match(allAroundHtml.slice(allAroundHtml.indexOf('id="stadions"')), /Voorbeeldpark/)
    const stadiumsPage = await fetch(`${origin}/wedstrijden/rondom/stadions`)
    const stadiumsHtml = await stadiumsPage.text()
    assert.equal(stadiumsPage.status, 200)
    assert.deepEqual(stadiumsHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Stadions sinds 1990/91</h1>',
    ])
    assert.match(stadiumsHtml, /href="\/wedstrijden\/rondom\/alle#stadions"/)
    assert.match(stadiumsHtml, /Voorbeeldpark/)
    assert.deepEqual(barOf(stadiumsHtml), barOf(allAroundHtml))
    assert.doesNotMatch(stadiumsHtml, /<h2/)
    // The theme page Verloop (#1816): the season picker as its one choice, without "Alle
    // seizoenen", three key figures of the league and the cards of level 2. The made-up results
    // of the current season are of six clubs, so it has no card with our place per round.
    const seasonThemePage = await fetch(`${origin}/wedstrijden/verloop`)
    const seasonThemeHtml = await seasonThemePage.text()
    assert.equal(seasonThemePage.status, 200)
    assert.match(seasonThemeHtml, /<title>Verloop \d{4}\/\d{2}[^<]*<\/title>/)
    assert.match(seasonThemeHtml, /<h1 class="hf-heading-1">Verloop<\/h1><\/div><div class="hf-page-toolbar"/)
    assert.deepEqual(
      [...seasonThemeHtml.matchAll(/<h([23])[^>]*? id="([^"]+)"/g)].map(([, level, id]) => `${level} ${id}`),
      ['2 vorm', '2 reeksen', '2 uitschieters'],
    )
    assert.doesNotMatch(seasonThemeHtml, /Meer van/)
    assert.deepEqual(
      [...seasonThemeHtml.matchAll(/<span class="hf-key-figure-label">([^<]+)<\/span>/g)].map(([, label]) => label),
      ['plek in de Eredivisie', 'punten', 'wedstrijden in de Eredivisie'],
    )
    assert.match(seasonThemeHtml, /<form [^>]*action="\/wedstrijden\/verloop\/kies"/)
    assert.doesNotMatch(seasonThemeHtml, /Alle seizoenen|aria-label="Welke wedstrijden"/)
    assertCardShortcuts(seasonThemeHtml)
    assert.ok(barOf(seasonThemeHtml).includes('Verloop /wedstrijden/verloop (current)'))
    // The card of the season: the chart, and the table per round of the Eredivisie under it.
    assert.match(
      seasonThemeHtml,
      /<caption class="hf-visually-hidden">Uitslagen van sc Heerenveen dit seizoen per speelronde, met de punten[^<]*<\/caption>/,
    )
    // The card of the streaks counts every match: the table, and no list of the latest matches.
    assert.match(seasonThemeHtml, /<h2[^>]*id="reeksen">.*?href="#reeksen">Reeks/s)
    assert.match(
      seasonThemeHtml,
      /<caption class="hf-visually-hidden">De reeksen van sc Heerenveen in de Eredivisie, de KNVB Beker en de play-offs dit seizoen<\/caption>/,
    )
    assert.match(seasonThemeHtml, /<th scope="row">De nul gehouden<\/th>/)
    assert.match(seasonThemeHtml, /id="vorm".*?Alleen de Eredivisie(?:\. [^<]*)?<\/p><\/section>/s)
    assert.match(seasonThemeHtml, />Alle wedstrijden van het seizoen<\/p>/)
    // Uitschieters, the last card of the side column, counts every match too (#2702).
    assert.match(seasonThemeHtml, /<h2[^>]*id="uitschieters">.*?href="#uitschieters">Uit/s)
    assert.match(seasonThemeHtml, /id="uitschieters".*?Alle wedstrijden/s)
    assert.match(seasonThemeHtml, closedSourcesDisclosure)
    const pickedSeason = await fetch(`${origin}/wedstrijden/verloop/kies?seizoen=alle`, { redirect: 'manual' })
    assert.equal(pickedSeason.status, 303)
    assert.equal(pickedSeason.headers.get('location'), '/wedstrijden/verloop')
    assert.equal((await fetch(`${origin}/wedstrijden/verloop/2099-00`)).status, 404)
    // The theme page Historie (#1816): the switch as its one choice, four key figures, the
    // chart of our place across the page, then the table of the seasons, each with a link to
    // its page Verloop, Per competitie (#1938) under it, and the results per head coach in the
    // second column.
    const historyPage = await fetch(`${origin}/wedstrijden/historie`)
    const historyHtml = await historyPage.text()
    assert.equal(historyPage.status, 200)
    assert.match(historyHtml, /<title>Historie sinds 1990\/91[^<]*<\/title>/)
    assert.match(historyHtml, /<h1 class="hf-heading-1">Historie<\/h1><\/div><div class="hf-page-toolbar"/)
    assert.deepEqual(
      [...historyHtml.matchAll(/<h([23])[^>]*? id="([^"]+)"/g)].map(([, level, id]) => `${level} ${id}`),
      [
        '2 onze-plek-per-seizoen',
        '2 seizoenen-in-cijfers',
        '2 per-competitie',
        '2 eredivisie-sinds-1990-91',
        '2 resultaten-per-hoofdtrainer',
      ],
    )
    // The card of the finished seasons added up (#2062): the two seasons before the last one,
    // in which Testdorp FC got two points more than we did and Oefenveld AFC far fewer.
    const allTimeCard = linkCardOf(historyHtml, 'eredivisie-sinds-1990-91')
    assert.match(allTimeCard, new RegExp(`>Onze eindstanden opgeteld, tot en met ${seasonsAgo(2)}\\.</p>`))
    assert.match(allTimeCard, /tot en met \d{4}\/\d{2}<\/caption>/)
    assert.deepEqual(
      [...allTimeCard.matchAll(/<tr[^>]*><td[^>]*>(\d+)<\/td><th scope="row">(.*?)<\/th>(.*?)<\/tr>/g)].map(
        ([, place, club, figures]) => [place, club.replaceAll(/<[^>]*>/g, ''), ...figures.match(/(?<=>)[\d.]+(?=<)/g)],
      ),
      [
        ['1', 'Testdorp FC', '2', '1.720'],
        ['2', 'sc Heerenveen, onze club', '2', '1.718'],
        ['3', 'Oefenveld AFC', '2', '1.660'],
      ],
    )
    // The heading of this card is an anchor, so the way on is the last link and not the first.
    const [allTimeAnchor, allTimeText] = wayOf(historyHtml, 'eredivisie-sinds-1990-91')
    assert.equal(allTimeAnchor, '#eredivisie-sinds-1990-91')
    assert.match(allTimeText, /Naar de ranglijst$/)
    assert.match(linkCardOf(historyHtml, 'eredivisie-sinds-1990-91'), /href="\/wedstrijden\/historie\/eredivisie"/)
    const allTimeHtml = await (await fetch(`${origin}/wedstrijden/historie/eredivisie`)).text()
    assert.match(allTimeHtml, /<h1 class="hf-heading-1">Eredivisie sinds 1990\/91<\/h1>/)
    assert.match(allTimeHtml, /href="\/wedstrijden\/historie#eredivisie-sinds-1990-91"/)
    assert.ok(barOf(allTimeHtml).includes('Historie /wedstrijden/historie (current)'))
    assert.match(allTimeHtml, />sc Heerenveen: 2 punten aftrek\.<\/span><\/li>/)
    assert.match(
      historyHtml,
      /<span class="hf-key-figure-label">seizoen(?:en)? sinds \d{4}\/\d{2}<\/span>.*?<span class="hf-key-figure-label">wedstrijden<\/span>.*?<span class="hf-key-figure-label">gewonnen, gelijk, verloren<\/span>.*?<span class="hf-key-figure-label">doelpunten<\/span>/s,
    )
    assert.doesNotMatch(historyHtml, /<select|id="op-deze-dag"/)
    assertCardShortcuts(historyHtml)
    assert.ok(barOf(historyHtml).includes('Historie /wedstrijden/historie (current)'))
    // The table of the seasons says what it counts, and with every competition what the place
    // is (#1802).
    assert.match(
      historyHtml,
      /<caption class="hf-visually-hidden">De seizoenen van sc Heerenveen: de plek in de competitie waarin we speelden/,
    )
    assert.match(
      historyHtml,
      /Winst, gelijk, verlies en doelpunten zijn van alle competities\. De plek is die in de competitie, ook bij een andere keuze\./,
    )
    assert.match(
      historyHtml,
      /<div aria-label="Welke wedstrijden"[^>]*>.*?href="\/wedstrijden\/historie\?competitie=beker"/s,
    )
    assert.match(
      historyHtml,
      /<th scope="row"><a href="\/wedstrijden\/verloop"><span class="hf-data-table-whole">[^<]*<\/span> \(nu\)<\/a><\/th>/,
    )
    assert.match(historyHtml, /<th scope="row"><a href="\/wedstrijden\/verloop\/\d{4}-\d{2}">/)
    assert.match(historyHtml, /Een seizoen linkt naar zijn pagina Verloop\./)
    assert.match(historyHtml, /Alleen de competitie, ook bij een andere keuze/)
    assert.match(historyHtml, /href="\/wedstrijden\/historie\/seizoenen"[^>]*>Naar Seizoenen in /)
    assert.equal((await fetch(`${origin}/wedstrijden/historie?competitie=onzin`)).status, 404)
    // The theme page Records (#2702): the switch as its one choice, no key figures, the biggest
    // matches and the longest runs, the last as links to the Uitschieters of a season.
    const recordsPage = await fetch(`${origin}/wedstrijden/records`)
    const recordsHtml = await recordsPage.text()
    assert.equal(recordsPage.status, 200)
    assert.match(recordsHtml, /<title>Records sinds 1990\/91[^<]*<\/title>/)
    assert.match(recordsHtml, /<h1 class="hf-heading-1">Records<\/h1><\/div><div class="hf-page-toolbar"/)
    assert.deepEqual(
      [...recordsHtml.matchAll(/<h([23])[^>]*? id="([^"]+)"/g)].map(([, level, id]) => `${level} ${id}`),
      ['2 uitschieters', '2 reeksen'],
    )
    assert.match(recordsHtml, /href="\/wedstrijden\/verloop(?:\/\d{4}-\d{2})?#uitschieters"/)
    assert.doesNotMatch(recordsHtml, /<select|Kerngetallen/)
    assert.ok(barOf(recordsHtml).includes('Records /wedstrijden/records (current)'))
    assert.equal((await fetch(`${origin}/wedstrijden/records?competitie=onzin`)).status, 404)
    // The list page of every season (#2057): below Historie, with a way back to the card, the
    // bar of Historie and every row in the HTML of the server.
    const seasonList = await fetch(`${origin}/wedstrijden/historie/seizoenen`)
    const seasonListHtml = await seasonList.text()
    assert.equal(seasonList.status, 200)
    assert.deepEqual(seasonListHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Seizoenen in cijfers sinds 1990/91</h1>',
    ])
    assert.match(seasonListHtml, /href="\/wedstrijden\/historie#seizoenen-in-cijfers"/)
    assert.deepEqual(barOf(seasonListHtml), barOf(historyHtml))
    assert.match(seasonListHtml, /<th scope="row"><a href="\/wedstrijden\/verloop\/\d{4}-\d{2}">/)
    assert.doesNotMatch(seasonListHtml, /<h2/)
    assert.equal((await fetch(`${origin}/wedstrijden/historie/seizoenen?competitie=onzin`)).status, 404)
    // Per competitie has a row for each kind of competition with a match, each a link to the
    // search of matches with that competition chosen. Every European cup has a row of its own
    // (#1354), and there is no row Europa. It follows the switch (#1938).
    assert.match(historyHtml, /<th scope="row"><a href="\/wedstrijden\/zoeken\?competitie=eredivisie"/)
    assert.doesNotMatch(historyHtml, /<th scope="row"><a href="\/wedstrijden\/zoeken\?competitie=europa"/)
    const cupHistoryHtml = await (await fetch(`${origin}/wedstrijden/historie?competitie=beker`)).text()
    assert.match(cupHistoryHtml, /id="per-competitie".*?Alleen de KNVB Beker en de Johan Cruijff Schaal, sinds/s)
    assert.doesNotMatch(cupHistoryHtml, /<th scope="row"><a href="\/wedstrijden\/zoeken\?competitie=eredivisie"/)
    // The theme pages Beker and Europa (#1938): no choice, the key figures, their cards and
    // their link in the bar as the current one. The made-up opponents of Europe have no
    // country, so the figure of the countries is left out. The made-up club that put us out of
    // the cup in 1992/93 and 1996/97 has a row in Uitgeschakeld door (#1944). Verlenging en
    // strafschoppen has a match in each row: a defeat of 1996/97 in 90 minutes, a win and the
    // defeat of 1992/93 after extra time, and a shoot-out won and one lost (#2020).
    const cupPage = await fetch(`${origin}/wedstrijden/beker?competitie=onzin`)
    const cupHtml = await cupPage.text()
    assert.equal(cupPage.status, 200)
    assert.match(cupHtml, /<title>KNVB Beker sinds 1990\/91[^<]*<\/title>/)
    assert.match(cupHtml, /<h1 class="hf-heading-1">Beker<\/h1>/)
    assert.ok(barOf(cupHtml).includes('Beker /wedstrijden/beker (current)'))
    // The season picker is the only choice.
    assert.match(cupHtml, /action="\/wedstrijden\/beker\/kies"/)
    assert.doesNotMatch(cupHtml, /aria-label="Welke wedstrijden"|Op deze pagina/)
    assert.deepEqual(
      [...cupHtml.matchAll(/<h([23])[^>]*? id="([^"]+)"/g)].map(([, level, id]) => `${level} ${id}`),
      ['2 per-seizoen', '2 hoe-ver-we-kwamen', '2 uitgeschakeld-door', '2 beslissing'],
    )
    assert.match(cupHtml, /aria-label="Meer over de beker"/)
    assert.deepEqual(
      [
        ...(cupHtml.split('id="beslissing"')[1] ?? '').matchAll(
          /<tr><th scope="row">([^<]+)<\/th><td[^>]*>(\d+)<\/td><td[^>]*>(\d+)<\/td><td[^>]*>(\d+)<\/td><td[^>]*>(\d+)<\/td><\/tr>/g,
        ),
      ].map((row) => row.slice(1).join(' ')),
      ['In 90 minuten 1 0 0 1', 'Na verlenging 2 1 0 1', 'Na strafschoppen 2 1 0 1'],
    )
    assert.match(
      cupHtml,
      /id="uitgeschakeld-door".*?<th scope="row"><a href="\/tegenstanders\/sv-archiefdorp">SV Archiefdorp<\/a><\/th><td[^>]*>2<\/td>/s,
    )
    assert.match(
      cupHtml,
      /<span class="hf-key-figure-label">wedstrijd(?:en)? in de beker<\/span>.*?<span class="hf-key-figure-label">keer de beker gewonnen<\/span>/s,
    )
    assert.match(cupHtml, closedSourcesDisclosure)
    // The page of a season of the cup (#2805), of the made-up old matches of 1992/93.
    const cupSeason = `${origin}/wedstrijden/beker/1992-93`
    const cupSeasonResponse = await fetch(cupSeason)
    const cupSeasonHtml = await cupSeasonResponse.text()
    assert.equal(cupSeasonResponse.status, 200)
    assert.match(cupSeasonHtml, /<title>KNVB Beker 1992\/93[^<]*<\/title>/)
    assert.ok(barOf(cupSeasonHtml).includes('Beker /wedstrijden/beker/1992-93 (current)'))
    assert.match(cupSeasonHtml, /aria-label="Vorig en volgend seizoen"/)
    assert.deepEqual(anchorProblems(cupSeason, cupSeasonHtml, cupSeasonAnchors), [])
    const europePage = await fetch(`${origin}/wedstrijden/europa`)
    const europeHtml = await europePage.text()
    assert.equal(europePage.status, 200)
    assert.match(europeHtml, /<title>Europa sinds 1990\/91[^<]*<\/title>/)
    assert.match(europeHtml, /<h1 class="hf-heading-1">Europa<\/h1>/)
    assert.ok(barOf(europeHtml).includes('Europa /wedstrijden/europa (current)'))
    // The season picker is the only choice.
    assert.match(europeHtml, /action="\/wedstrijden\/europa\/kies"/)
    assert.doesNotMatch(europeHtml, /aria-label="Welke wedstrijden"|Op deze pagina/)
    assert.deepEqual(
      [...europeHtml.matchAll(/<h([23])[^>]*? id="([^"]+)"/g)].map(([, level, id]) => `${level} ${id}`),
      ['2 per-seizoen', '2 europa-per-land'],
    )
    assert.match(europeHtml, /<span class="hf-key-figure-label">wedstrijd(?:en)? in Europa<\/span>/)
    assert.match(europeHtml, closedSourcesDisclosure)
    // The page Beker en Europa became Beker and Europa, without a redirect (#1938).
    const old = '/wedstrijden/beker-en-europa'
    assert.equal((await fetch(`${origin}${old}`, { redirect: 'manual' })).status, 404, old)
    // The page of a European season (#2806), of the made-up old matches of 2004/05.
    const europeSeason = `${origin}/wedstrijden/europa/2004-05`
    const europeSeasonResponse = await fetch(europeSeason)
    const europeSeasonHtml = await europeSeasonResponse.text()
    assert.equal(europeSeasonResponse.status, 200)
    assert.match(europeSeasonHtml, /<title>Europa 2004\/05[^<]*<\/title>/)
    assert.ok(barOf(europeSeasonHtml).includes('Europa /wedstrijden/europa/2004-05 (current)'))
    assert.match(europeSeasonHtml, /aria-label="Vorig en volgend seizoen"/)
    assert.deepEqual(anchorProblems(europeSeason, europeSeasonHtml, europeSeasonAnchors), [])
    // Cijfers is gone, with no redirect (#1817), and so are the addresses of Statistieken, as
    // it was called before.
    for (const old of [
      '/wedstrijden/cijfers',
      '/wedstrijden/cijfers/alle',
      '/statistieken',
      '/statistieken/2025-26',
      '/statistieken/kies',
    ]) {
      const gone = await fetch(`${origin}${old}`, { redirect: 'manual' })
      assert.equal(gone.status, 404, `${old} must be "niet gevonden"`)
    }

    // The page Spelers has the card Selectie with the squad of the season in the main column,
    // and the card with everybody who scored in the sidebar, which is the card that stood on
    // the page Cijfers before it got the top 5. Spelers is an item of the menu.
    // The page of a player (#1079): his name as the heading, his year and never the whole
    // date, and Spelers as the current part of the menu.
    await addProefmanPage(database)

    const playerPage = await fetch(`${origin}/spelers/wouter-proefman`)
    const playerHtml = await playerPage.text()
    assert.equal(playerPage.status, 200)
    assert.match(
      playerHtml,
      /<h1[^>]*><span class="hf-player-name"><span class="hf-player-name-given">Wouter<\/span> <span class="hf-player-name-surname">Proefman<\/span><\/span><\/h1>/,
    )
    assert.match(playerHtml, /<title>Wouter Proefman – Spelers – sc Heerenveen Fansite<\/title>/)
    // A player from an earlier season has his year and no age: we hold no date of death.
    assert.match(playerHtml, /1990(<\/span>)?<\/p>/)
    assert.doesNotMatch(playerHtml, /\d+ jaar/)
    assert.doesNotMatch(playerHtml, /1990-03-14|14 maart 1990/)
    assert.match(playerHtml, /<a aria-current="page" class="hf-navigation-link" href="\/spelers">Spelers<\/a>/)
    assertOneCredit(playerHtml, 'the page of a player')
    await checkPlayerShareImage(playerHtml)

    // The page with all his goals (#2525), linked from the foot of Per seizoen.
    assert.match(playerHtml, /href="\/spelers\/wouter-proefman\/doelpunten"/)
    const goalsPage = await fetch(`${origin}/spelers/wouter-proefman/doelpunten`)
    const scoredHtml = await goalsPage.text()
    assert.equal(goalsPage.status, 200)
    assert.match(scoredHtml, /<h1[^>]*>Doelpunten van (<!-- -->)?Wouter Proefman<\/h1>/)
    assert.match(scoredHtml, /<title>Doelpunten van Wouter Proefman – Spelers – sc Heerenveen Fansite<\/title>/)
    assertOneCredit(scoredHtml, 'the page of the goals of a player')

    // The overview of all players (#1138), by name and by country: each its own address with
    // Spelers as the current part of the menu, the made-up player from the seed under his
    // letter, and no mark that keeps a search engine away.
    for (const [path, view] of [
      ['/spelers/overzicht', 'Op naam'],
      ['/spelers/overzicht/land', 'Op land'],
    ]) {
      const overview = await fetch(`${origin}${path}`)
      const overviewHtml = await overview.text()
      assert.equal(overview.status, 200, path)
      assert.match(overviewHtml, /<h1[^>]*>Alle spelers<\/h1>/, path)
      // The item Spelers holds the sub-page Overzicht, which is the current page (#1141).
      assert.match(
        overviewHtml,
        /<a aria-current="true" class="hf-navigation-link" href="\/spelers">Spelers<\/a>/,
        path,
      )
      assert.match(overviewHtml, /<a aria-current="page"[^>]*href="\/spelers\/overzicht"[^>]*>Overzicht</, path)
      assert.match(
        overviewHtml,
        new RegExp(`<a aria-current="page"[^>]*href="${path.replaceAll('/', '\\/')}"[^>]*>.*?${view}`),
        path,
      )
      assert.match(overviewHtml, /Wouter|Proefman/, path)
      assertOneCredit(overviewHtml, path)
      assert.doesNotMatch(overviewHtml, /noindex/, path)
    }

    // The search for a player (#1130): the form without a search, the made-up player with a
    // part of his name (and without an accent), no player for an unknown name, and the error at
    // the field for a word that is too short. The page keeps search engines away.
    const searchBase = `${origin}/spelers/zoeken`
    const searchHtml = await (await fetch(searchBase)).text()
    assert.match(searchHtml, /<h1[^>]*>Zoeken naar een speler<\/h1>/)
    assert.match(searchHtml, /noindex/)
    assert.match(searchHtml, /<a aria-current="true" class="hf-navigation-link" href="\/spelers">Spelers<\/a>/)
    assert.match(searchHtml, /<a aria-current="page"[^>]*href="\/spelers\/zoeken"[^>]*>Zoeken</)

    for (const q of ['proefm', 'Wouter+Próefman']) {
      const found = await fetch(`${searchBase}?q=${q}`)
      const foundHtml = await found.text()
      assert.equal(found.status, 200, q)
      assert.match(foundHtml, />1 speler(<!-- -->)? voor/, q)
      assert.match(foundHtml, /href="\/spelers\/wouter-proefman"/, q)
      assertOneCredit(foundHtml, `/spelers/zoeken?q=${q}`)
    }

    const nobody = await (await fetch(`${searchBase}?q=bestaat+echt+niet`)).text()
    assert.match(nobody.replaceAll('<!-- -->', ''), />Geen spelers voor ‘bestaat echt niet’</)
    assert.match(await (await fetch(`${searchBase}?q=a`)).text(), /Schrijf woorden van minstens 2 tekens\./)

    // The search for a match (#1150): the form without a choice, the made-up matches for a
    // choice, nothing for a choice that fits no match, and values that do not exist. The page
    // keeps search engines away.
    const matchSearchBase = `${origin}/wedstrijden/zoeken`
    const matchSearchHtml = await (await fetch(matchSearchBase)).text()
    assert.match(matchSearchHtml, /<h1[^>]*>Zoeken in wedstrijden<\/h1>/)
    assert.match(matchSearchHtml, /noindex/)
    assertOneCredit(matchSearchHtml, '/wedstrijden/zoeken')
    assert.match(matchSearchHtml, /<a aria-current="page"[^>]*href="\/wedstrijden\/zoeken"[^>]*>Zoeken</)
    assert.doesNotMatch(matchSearchHtml, /id="resultaten"/)

    const awayWins = await fetch(`${matchSearchBase}?waar=uit&uitslag=gewonnen`)
    const awayWinsHtml = await awayWins.text()
    assert.equal(awayWins.status, 200)
    assert.match(awayWinsHtml.replaceAll('<!-- -->', ''), /id="resultaten">\d+ wedstrijd(en)?<\/h2>/)
    assert.match(awayWinsHtml, /Alle uitwedstrijden die we wonnen/)
    assert.match(awayWinsHtml, /class="hf-chip"/)

    const nothing = await fetch(
      `${matchSearchBase}?waar=thuis&uitslag=verloren&dag=vrijdag&doelpuntenmaker=bestaat+echt+niet`,
    )
    assert.equal(nothing.status, 200)
    assert.match(await nothing.text(), />Geen wedstrijden</)

    const nonsense = await fetch(`${matchSearchBase}?tegen=onzin&van=1850/51&competitie=onzin&wij=1000`)
    assert.equal(nonsense.status, 200)
    assert.doesNotMatch(await nonsense.text(), /id="resultaten"/)

    const playersPage = await fetch(`${origin}/spelers`)
    const playersHtml = await playersPage.text()
    assert.equal(playersPage.status, 200)
    assert.match(playersHtml, /<h1[^>]*>Spelers<\/h1>/)
    // Spelers is an item of the main menu, the current page, with the bar of Doelpunten,
    // Speeltijd, Records, Selecties, Overzicht and Zoeken under the menu (#1890, #2762), and
    // none of them is the current page.
    assert.match(
      playersHtml,
      /<a aria-current="page" class="hf-navigation-link" href="\/spelers">Spelers<\/a><div class="hf-navigation-bar">.*?href="\/spelers\/doelpunten">Doelpunten<\/a>.*?href="\/spelers\/speeltijd">Speeltijd<\/a>.*?href="\/spelers\/records">Records<\/a>.*?href="\/spelers\/selecties">Selecties<\/a>.*?href="\/spelers\/overzicht">Overzicht<\/a>.*?href="\/spelers\/zoeken">Zoeken<\/a>/s,
    )
    assert.doesNotMatch(playersHtml, /aria-current="true"/)
    assert.doesNotMatch(
      playersHtml,
      /class="hf-navigation-sublink" aria-current|aria-current="page" class="hf-navigation-sublink"/,
    )
    // The bar of /spelers follows its cards (#2489).
    assertCardShortcuts(playersHtml)
    for (const id of [
      'doelpuntenmakers',
      'sinds-1990-91',
      'bijzondere-doelpunten',
      'speeltijd-per-speler',
      'assists',
      'minuten',
      'negentig-minuten',
      'starters',
      'finishers',
    ]) {
      assert.doesNotMatch(playersHtml, new RegExp(`id="${id}"`))
    }
    assert.doesNotMatch(playersHtml, /<table|Welke wedstrijden/)
    // The made-up squad is whole: the sentence says so, the four positions are parts of the
    // card in the order of the goal to the front, and the shirt number comes before the name.
    const squadCard = /<section[^>]*aria-labelledby="selectie">.*?<\/section>/s.exec(playersHtml)?.[0] ?? ''
    assert.match(squadCard, /^<section class="hf-card" /)
    assert.match(
      squadCard.replaceAll(/<[^>]*>/g, ' '),
      /We kennen \d+ spelers van dit seizoen\. Waarschijnlijk staat iedereen uit de selectie erbij\./,
    )
    assert.deepEqual(
      [...squadCard.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map(([, name]) => name),
      ['Doelmannen', 'Verdedigers', 'Middenvelders', 'Aanvallers'],
    )
    assert.match(
      squadCard,
      /hf-player-name-number">1<\/span> <span class="hf-player-name-line hf-player-name-line-flagged"><span class="hf-player-name-flag"><img alt="Nederland" class="hf-flag"[^>]*\/> <\/span><span class="hf-player-name-text">.*?Brandsma/s,
    )
    // A player without a country, among others who have one, has an empty place for the flag.
    assert.match(squadCard, /<span class="hf-flag"><\/span><\/span><span class="hf-player-name-text">/)
    assert.ok(playersHtml.indexOf('id="selectie"') < playersHtml.indexOf('aria-label="Meer over de spelers"'))
    // The sidebar starts with the soft card "In het kort", after the squad in the order of the
    // page.
    // The made-up squad has countries, so the card has Spelers and Landen, and no date of birth
    // (the age lines depend on how many made-up players have a date, so they are not asserted).
    const summaryCard =
      /aria-label="Meer over de spelers"><section class="hf-card hf-card-soft" aria-labelledby="in-het-kort">.*?<\/section>/s.exec(
        playersHtml,
      )?.[0] ?? ''
    assert.match(summaryCard.replaceAll(/<[^>]*>/g, ''), /In het kortSpelers\d+/)
    assert.match(
      summaryCard,
      /<dl class="hf-description-list hf-description-list-stacked hf-description-list-aligned">/,
    )
    assert.doesNotMatch(summaryCard, /\d{4}-\d{2}-\d{2}/)
    // The card Meer van is gone (#2704).
    assert.doesNotMatch(playersHtml, /Meer van/)
    assert.ok(playersHtml.indexOf('id="in-het-kort"') < playersHtml.indexOf('id="kort-doelpuntenmakers"'))
    // Below it are the small cards of the top of the season: Doelpuntenmakers links to its
    // large card, and De nul gehouden lists its matches instead (#2002).
    assert.doesNotMatch(playersHtml, /cijfers-van-dit-seizoen/)
    const smallCard = (id) =>
      new RegExp(`<section class="hf-card hf-card-soft" aria-labelledby="${id}">.*?</section>`, 's').exec(
        playersHtml,
      )?.[0]
    assert.ok(smallCard('kort-doelpuntenmakers')?.includes('href="/spelers/doelpunten#doelpuntenmakers"'))
    assert.ok(smallCard('kort-de-nul-gehouden'), '/spelers has the card kort-de-nul-gehouden')
    assert.match(playersHtml, closedSourcesDisclosure)
    // The route behind the season picker sends the visitor on to the page of the season.
    const pickedPlayers = await fetch(`${origin}/spelers/kies?seizoen=2099-00`, { redirect: 'manual' })
    assert.equal(pickedPlayers.status, 303)
    assert.equal(pickedPlayers.headers.get('location'), '/spelers')
    assert.equal((await fetch(`${origin}/spelers/2099-00`)).status, 404)

    // The page Cijfers of Spelers ended with the three theme pages (#1890), without a redirect:
    // everything below it is "niet gevonden".
    for (const path of ['/spelers/cijfers', '/spelers/cijfers/alle', '/spelers/cijfers/2025-26']) {
      assert.equal((await fetch(`${origin}${path}`, { redirect: 'manual' })).status, 404, `${path} is not found`)
    }

    // The theme page Doelpunten of Spelers (#1886). The heading is the only h1, and the bar "Op
    // deze pagina" comes from five cards. The columns are as wide as each other (#2311). The
    // made-up season has a match record, but too few assists for the card Assists (#2707), so
    // the left column has Doelpuntenmakers, white, and the right one Matchwinnaars, Records van
    // spelers, Meerdere doelpunten, Strafschopnemers and Invallers die scoorden, soft. All have
    // an anchor; the old anchor
    // `topscorers` is not on this new page. Betrokken bij doelpunten and the minutes per goal
    // need more records than the made-up season has. The four key figures count the goals of
    // the players, and the route behind the season picker keeps the choice of competition.
    const keyFiguresOf = (html) =>
      [...(/<ul aria-label="Kerngetallen".*?<\/ul>/s.exec(html)?.[0] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(
        ([, item]) =>
          item
            .replaceAll(/<[^>]*>/g, ' ')
            .replaceAll(/\s+/g, ' ')
            .replaceAll(' ,', ',')
            .trim(),
      )
    const playerGoalsPage = await fetch(`${origin}/spelers/doelpunten`)
    const playerGoalsHtml = await playerGoalsPage.text()
    assert.equal(playerGoalsPage.status, 200)
    assert.deepEqual(playerGoalsHtml.match(/<h1[^>]*>.*?<\/h1>/g), ['<h1 class="hf-heading-1">Doelpunten</h1>'])
    assert.match(playerGoalsHtml, /<title>Doelpuntenmakers \d{4}\/\d{2}[^<]*<\/title>/)
    assertCardShortcuts(playerGoalsHtml)
    assert.deepEqual(
      [...playerGoalsHtml.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id),
      [
        'doelpuntenmakers',
        'matchwinnaars',
        'records-van-spelers',
        'meerdere-doelpunten',
        'strafschopnemers',
        'invallers-die-scoorden',
      ],
    )
    const playerGoalsCard = (html, id) =>
      new RegExp(`<section[^>]*aria-labelledby="${id}">.*?</section>`, 's').exec(html)?.[0] ?? ''
    assert.doesNotMatch(playerGoalsHtml, /hf-heading-alias|doelpunten-per-land/)
    assert.ok(playerGoalsHtml.includes('--hf-page-columns:var(--hf-page-columns-equal)'), 'two equal columns')
    assert.match(
      playerGoalsHtml,
      /style="grid-area:main" aria-label="De doelpuntenmakers van het seizoen"><section class="hf-card hf-card-shareable" aria-labelledby="doelpuntenmakers">/,
    )
    assert.match(
      playerGoalsHtml,
      /style="grid-area:side" aria-label="De matchwinnaars, de records, meerdere doelpunten, de strafschopnemers en de invallers die scoorden"><section class="hf-card hf-card-soft hf-card-shareable" aria-labelledby="matchwinnaars">/,
    )
    // Betrokken bij doelpunten is not there, nor the minutes per goal of Doelpuntenmakers, and
    // no season without records has the line. The records cover too little of the made-up
    // season for a ranking of assists (#2609): no card Assists, but one sentence below the
    // columns (#2707).
    assert.ok(!playerGoalsHtml.includes('aria-labelledby="assists"'))
    const assistsSentences = [...playerGoalsHtml.matchAll(/<p[^>]*>[^<]*kennen we er bij \d+ de assist\.<\/p>/g)]
    assert.equal(assistsSentences.length, 1)
    assert.ok(assistsSentences[0].index > playerGoalsHtml.indexOf('style="grid-area:side"'))
    assert.ok(!playerGoalsHtml.includes('aria-labelledby="betrokken"'), 'the made-up season has too few goals')
    assert.doesNotMatch(playerGoalsCard(playerGoalsHtml, 'doelpuntenmakers'), /minuten per doelpunt/)
    assert.doesNotMatch(playerGoalsHtml, /hebben we geen opstellingen, dus er staan geen assists en invallers/)
    // The card of the substitutes who scored is soft, as the cards of the goals themselves.
    assert.match(playerGoalsCard(playerGoalsHtml, 'invallers-die-scoorden'), /^<section class="hf-card hf-card-soft/)
    // Records is soft, in the right column, and a season has no record of the most goals in a
    // season. Meerdere doelpunten lists every time a player scored twice (the made-up season
    // has two doubles and no hattrick), and Strafschopnemers has the sentence with the share
    // (#2653).
    const recordsCard = playerGoalsCard(playerGoalsHtml, 'records-van-spelers')
    assert.match(recordsCard, /^<section class="hf-card hf-card-soft hf-card-shareable"/)
    assert.doesNotMatch(recordsCard, /Meeste doelpunten in één wedstrijd/)
    assert.doesNotMatch(recordsCard, /Meeste doelpunten in één seizoen/)
    assert.ok(playerGoalsHtml.indexOf('id="records-van-spelers"') > playerGoalsHtml.indexOf('style="grid-area:side"'))
    // Matchwinnaars is soft too, the first card of the right column, before Records.
    const winnersCard = playerGoalsCard(playerGoalsHtml, 'matchwinnaars')
    assert.match(winnersCard, /^<section class="hf-card hf-card-soft hf-card-shareable"/)
    assert.ok(playerGoalsHtml.indexOf('id="matchwinnaars"') < playerGoalsHtml.indexOf('id="records-van-spelers"'))
    // Of the three wins of the made-up season, one is by one goal: the maker of the 2–1 in
    // extra time is its match winner. Their row opens to the match, the day, the competition
    // and the minute, and the card says what a match winner is (#2096, #2485).
    assert.match(
      winnersCard,
      /<p class="hf-meta">De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd\.<\/p>/,
    )
    // One win decided is too few for a bar (#2650).
    assert.match(winnersCard, /<th class="hf-numeric" scope="col">.*zeges beslist/s)
    assert.doesNotMatch(winnersCard, /class="hf-bar /)
    assert.match(
      winnersCard,
      /<ul[^>]* aria-label="De zeges die [^"]*Proefman besliste"[^>]*>.*?<span class="hf-short-match">.*?<time [^>]*>.*?Minuut 105<\/span>/s,
    )
    assert.doesNotMatch(winnersCard, /<details/)
    assert.doesNotMatch(winnersCard, /weten we niet/)
    const multipleCard = playerGoalsCard(playerGoalsHtml, 'meerdere-doelpunten')
    assert.match(multipleCard, /<ul[^>]*class="hf-figure-list".*?Proefman.*?<span class="hf-short-match">/s)
    const takersCard = playerGoalsCard(playerGoalsHtml, 'strafschopnemers')
    assert.match(takersCard, /<table/)
    assert.match(takersCard.replaceAll(/<[^>]*>/g, ''), /1 van de \d+ doelpunten was een strafschop \(\d+%\)/)
    assert.match(playerGoalsHtml, /<form [^>]*action="\/spelers\/doelpunten\/kies"/)
    assert.match(playerGoalsHtml, /<option value="alle">Alle seizoenen<\/option>/)
    assert.match(
      playerGoalsHtml,
      /<div aria-label="Welke wedstrijden"[^>]*>.*?href="\/spelers\/doelpunten\?competitie=eredivisie"/s,
    )
    const playerGoalsFigures = keyFiguresOf(playerGoalsHtml)
    assert.equal(playerGoalsFigures.length, 4)
    // "16 van de 104" when we don't know every scorer, and "6 van de 50" assists under the
    // limit of the assists (#2610).
    assert.match(
      playerGoalsFigures[0],
      /^\d+(?: van de \d+)? (?:doelpunt|doelpunten) van spelers, in alle competities$/,
    )
    assert.match(playerGoalsFigures[1], /^\d+ spelers? scoorde[n]?, in alle competities$/)
    // The third figure comes from the records (#2311), so its note says from how many matches.
    assert.match(
      playerGoalsFigures[2],
      /^\d+(?: van de \d+)? (?:doelpunt|doelpunten) met een assist, (?:zonder strafschoppen, |van de doelpunten die een assist kunnen hebben, )?in alle competities, uit \d+ van \d+ wedstrijden? met een opstelling$/,
    )
    assert.match(playerGoalsFigures[3], /^\d+ eigen (?:doelpunt|doelpunten), \d+ voor ons, \d+ tegen ons$/)
    assert.match(playerGoalsHtml, closedSourcesDisclosure)
    // No line under the key figures puts the season next to all seasons (#2485): the choice of
    // the season leads there.
    assert.doesNotMatch(playerGoalsHtml, /<p>Sinds /)
    const playerGoalsLeague = await (await fetch(`${origin}/spelers/doelpunten?competitie=eredivisie`)).text()
    assert.match(
      keyFiguresOf(playerGoalsLeague)[0],
      /^\d+(?: van de \d+)? (?:doelpunt|doelpunten) van spelers, in de Eredivisie$/,
    )
    assert.equal((await fetch(`${origin}/spelers/doelpunten?competitie=onzin`)).status, 404)
    assert.equal((await fetch(`${origin}/spelers/doelpunten/2099-00`)).status, 404)
    assert.equal((await fetch(`${origin}/spelers/doelpunten/onzin`)).status, 404)
    const pickedGoals = await fetch(`${origin}/spelers/doelpunten/kies?seizoen=alle&competitie=eredivisie`, {
      redirect: 'manual',
    })
    assert.equal(pickedGoals.status, 303)
    assert.equal(pickedGoals.headers.get('location'), '/spelers/doelpunten/alle?competitie=eredivisie')
    // All seasons: the same page with the card of the list of all seasons, which has the years
    // and the same anchor as the card of a season, and the cards Matchwinnaars,
    // Meerdere doelpunten and Strafschopnemers. Its key figures count from the first season.
    const allGoalsPage = await fetch(`${origin}/spelers/doelpunten/alle`)
    const allGoalsHtml = await allGoalsPage.text()
    assert.equal(allGoalsPage.status, 200)
    assert.deepEqual(allGoalsHtml.match(/<h1[^>]*>.*?<\/h1>/g), ['<h1 class="hf-heading-1">Doelpunten</h1>'])
    assert.match(allGoalsHtml, /<title>Doelpuntenmakers sinds 1990\/91[^<]*<\/title>/)
    assert.match(allGoalsHtml, /<option value="alle" selected="">Alle seizoenen<\/option>/)
    assert.deepEqual(
      [...allGoalsHtml.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id),
      ['doelpuntenmakers', 'matchwinnaars', 'meerdere-doelpunten', 'strafschopnemers'],
    )
    assert.doesNotMatch(allGoalsHtml, /topscorers-sinds-1990-91/)
    assertCardShortcuts(allGoalsHtml)
    // The records over all seasons are on their own page, which this page links to (#2762).
    // Strafschopnemers has the players with the most penalties above its sentence.
    assert.match(allGoalsHtml, /<a href="\/spelers\/records">Naar de records van /)
    // Matchwinnaars of all seasons says what a match winner is, and has no block of matches: it
    // ends with a link to the page that has them all (#2060).
    const allWinners = playerGoalsCard(allGoalsHtml, 'matchwinnaars')
    assert.match(allWinners, /De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd\./)
    assert.match(allWinners, /<a href="\/spelers\/doelpunten\/matchwinnaars">/)
    assert.doesNotMatch(allWinners, /<details|Toon de wedstrijden/)
    assert.match(playerGoalsCard(allGoalsHtml, 'strafschopnemers'), /<table/)
    assert.match(allGoalsHtml, /<th class="hf-top-scorers-years-column" scope="col">Jaren<\/th>/)
    assert.match(
      keyFiguresOf(allGoalsHtml)[0],
      /^\d+(?: van de \d+)? (?:doelpunt|doelpunten) van spelers, in alle competities sinds \d{4}\/\d{2}$/,
    )
    assert.match(allGoalsHtml, closedSourcesDisclosure)
    // The line under the key figures goes the other way: it says where they start and links to
    // the season going on, with the same choice of competition (#1891).
    assert.match(
      allGoalsHtml.replaceAll('<!-- -->', ''),
      /<p>Sinds \d{4}\/\d{2}, het eerste seizoen waarvan we wedstrijden hebben\. <a href="\/spelers\/doelpunten">Naar \d{4}\/\d{2}<\/a><\/p>/,
    )
    assert.match(
      await (await fetch(`${origin}/spelers/doelpunten/alle?competitie=eredivisie`)).text(),
      /href="\/spelers\/doelpunten\?competitie=eredivisie">Naar \d{4}\/\d{2}<\/a>/,
    )
    assert.equal((await fetch(`${origin}/spelers/doelpunten/alle?competitie=onzin`)).status, 404)
    // Records of Spelers (#2762): the cards in the order of a phone, the link to the records of
    // the matches and the bar of Spelers with Records as the current page. There is no card
    // Leeftijd: the site read the dates of birth, which it keeps for an hour, before the
    // made-up scorer got one. There is no card Posities either: the scorer has no line. With
    // five cards the page has the bar "Op deze pagina:".
    const playerRecordsPage = await fetch(`${origin}/spelers/records`)
    const playerRecordsHtml = await playerRecordsPage.text()
    assert.equal(playerRecordsPage.status, 200)
    assert.deepEqual(playerRecordsHtml.match(/<h1[^>]*>.*?<\/h1>/g), ['<h1 class="hf-heading-1">Records</h1>'])
    assert.match(playerRecordsHtml, /<title>Records van spelers sinds 1990\/91[^<]*<\/title>/)
    assert.deepEqual(
      [...playerRecordsHtml.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id),
      ['uitschieters', 'snelheid', 'reeksen', 'trouw', 'tegenstanders'],
    )
    assertCardShortcuts(playerRecordsHtml)
    assert.match(playerRecordsHtml, /<a href="\/wedstrijden\/records">Naar de records van /)
    assert.match(
      playerRecordsHtml,
      /href="\/spelers\/records"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/spelers\/records"/,
    )
    assert.equal((await fetch(`${origin}/spelers/records?competitie=onzin`)).status, 404)
    assert.match(
      await (await fetch(`${origin}/wedstrijden/records`)).text(),
      /<a href="\/spelers\/records">Naar de records van /,
    )
    // The list page of every scorer (#2056): over all seasons, with a way back to the card,
    // the bar of the page of all seasons and every row in the HTML of the server.
    const allScorersPage = await fetch(`${origin}/spelers/doelpunten/doelpuntenmakers`)
    const allScorersHtml = await allScorersPage.text()
    assert.equal(allScorersPage.status, 200)
    assert.deepEqual(allScorersHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Alle doelpuntenmakers sinds 1990/91</h1>',
    ])
    assert.match(allScorersHtml, /href="\/spelers\/doelpunten\/alle#doelpuntenmakers"/)
    assert.deepEqual(barOf(allScorersHtml), barOf(allGoalsHtml))
    assert.ok([...allScorersHtml.matchAll(/<th scope="row">/g)].length > 0)
    assert.doesNotMatch(allScorersHtml, /<h2/)
    assert.equal((await fetch(`${origin}/spelers/doelpunten/doelpuntenmakers?competitie=onzin`)).status, 404)
    // The list page of every time a player scored twice or more (#2703), with the way back and
    // the bar. The made-up season has doubles, so it has both tables.
    const multiplePage = await fetch(`${origin}/spelers/doelpunten/meerdere-doelpunten`)
    const multipleHtml = await multiplePage.text()
    assert.equal(multiplePage.status, 200)
    assert.deepEqual(multipleHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Meerdere doelpunten sinds 1990/91</h1>',
    ])
    assert.match(multipleHtml, /href="\/spelers\/doelpunten\/alle#meerdere-doelpunten"/)
    assert.deepEqual(barOf(multipleHtml), barOf(allGoalsHtml))
    assert.match(multipleHtml, /Per wedstrijd<\/h2>.*?<table.*?Per speler<\/h2>.*?<table/s)
    assert.equal((await fetch(`${origin}/spelers/doelpunten/meerdere-doelpunten?competitie=onzin`)).status, 404)
    const oldHattricks = await fetch(`${origin}/spelers/doelpunten/hattricks`, { redirect: 'manual' })
    assert.equal(oldHattricks.status, 404)
    // The list page of every match winner (#2060): over all seasons, with a way back to the
    // card, the bar of the page of all seasons, and every player with their wins and the
    // competition of each in the HTML of the server, closed.
    const matchWinnersPage = await fetch(`${origin}/spelers/doelpunten/matchwinnaars`)
    const matchWinnersHtml = await matchWinnersPage.text()
    assert.equal(matchWinnersPage.status, 200)
    assert.deepEqual(matchWinnersHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Matchwinnaars sinds 1990/91</h1>',
    ])
    assert.match(matchWinnersHtml, /href="\/spelers\/doelpunten\/alle#matchwinnaars"/)
    assert.deepEqual(barOf(matchWinnersHtml), barOf(allGoalsHtml))
    assert.match(
      matchWinnersHtml,
      /De matchwinnaar maakt bij een gelijke stand het laatste doelpunt van de wedstrijd\. (?:<!-- -->)?\d+ spelers? (?:deed|deden) dat\./,
    )
    assert.match(matchWinnersHtml, /<tr class="hf-top-scorers-panel" hidden=""/)
    // The goal that decided a win has its minute and no score after it: no screen reader words
    // of a score.
    assert.doesNotMatch(matchWinnersHtml, /stand \d+ tegen \d+/i)
    assert.match(matchWinnersHtml, /<ul[^>]* aria-label="De zeges die [^"]+ besliste"/)
    assert.match(
      matchWinnersHtml,
      /<span class="hf-top-scorers-part hf-top-scorers-competition">(?:Eredivisie|KNVB Beker)/,
    )
    assert.doesNotMatch(matchWinnersHtml, /<h2/)
    assert.equal((await fetch(`${origin}/spelers/doelpunten/matchwinnaars?competitie=onzin`)).status, 404)
    // The addresses those four lists had before #2076 are gone, without a redirect.
    for (const path of [
      '/wedstrijden/rondom/alle/scheidsrechters',
      '/spelers/doelpunten/alle/doelpuntenmakers',
      '/spelers/doelpunten/alle/hattricks',
      '/spelers/doelpunten/alle/matchwinnaars',
    ]) {
      assert.equal((await fetch(`${origin}${path}`, { redirect: 'manual' })).status, 404, path)
    }

    // The theme page Speeltijd of Spelers (#1888), for a season with line-ups. The made-up
    // season has one match record that is klaar, so the heading is the only h1, the cards of
    // the records are there (Speeltijd per speler and Formaties white in the wide column;
    // Minuten, Kaarten (#1893), Doelmannen (#1894), Negentig minuten, Starters and Finishers
    // soft in the side column), the bar "Op deze pagina" links to them, and the season picker
    // has no "Alle seizoenen". Assists, Betrokken bij doelpunten, Invallers die scoorden and
    // the minutes per goal moved to Doelpunten (#2311), and left no anchor behind.
    const playingTimePage = await fetch(`${origin}/spelers/speeltijd`)
    const playingTimeHtml = await playingTimePage.text()
    assert.equal(playingTimePage.status, 200)
    assert.deepEqual(playingTimeHtml.match(/<h1[^>]*>.*?<\/h1>/g), ['<h1 class="hf-heading-1">Speeltijd</h1>'])
    assert.match(playingTimeHtml, /<title>Speeltijd \d{4}\/\d{2}[^<]*<\/title>/)
    assertCardShortcuts(playingTimeHtml)
    assert.deepEqual(
      [...playingTimeHtml.matchAll(/<h2 [^>]*id="([^"]+)"/g)]
        .map(([, id]) => id)
        .filter((id) => id !== 'cijfers-van-supporters'),
      [
        'speeltijd-per-speler',
        'formaties',
        'minuten',
        'doelmannen',
        'kaarten',
        'negentig-minuten',
        'starters',
        'finishers',
      ],
    )
    assert.match(
      playingTimeHtml,
      /style="grid-area:main" aria-label="De speeltijd per speler, de formaties en de cijfers van de fans"><section class="hf-card hf-card-shareable" aria-labelledby="speeltijd-per-speler">/,
    )
    assert.match(
      playingTimeHtml,
      /style="grid-area:side" aria-label="De minuten, doelmannen, kaarten en wissels"><section class="hf-card hf-card-soft hf-card-shareable" aria-labelledby="minuten">/,
    )
    // Kaarten (#1893): the made-up record has a yellow and a yellow-red card of one player, so
    // the list has the columns Geel and Rood, his row, and the sentence on the yellow-red card.
    const cardsCard = playingTimeHtml.slice(
      playingTimeHtml.indexOf('aria-labelledby="kaarten"'),
      playingTimeHtml.indexOf('aria-labelledby="negentig-minuten"'),
    )
    assert.match(cardsCard, /<caption class="hf-visually-hidden">De top 5 van de spelers met de meeste kaarten/)
    assert.match(
      cardsCard,
      /<th class="hf-numeric" scope="col">.*?>geel<.*?<th class="hf-numeric" scope="col">.*?>rood</s,
    )
    assert.match(cardsCard, /<th scope="row">.*?Boerema/s)
    assert.match(cardsCard, /Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart\./)
    // The three cards of the goals are on Doelpunten, not here (#2311).
    for (const id of ['assists', 'invallers-die-scoorden', 'betrokken']) {
      assert.ok(!playingTimeHtml.includes(`aria-labelledby="${id}"`), `${id} is on Doelpunten`)
    }
    // Doelmannen (#1894): the made-up goalkeeper in the line-up has a row, under the columns
    // gespeeld, minuten and de nul. The one on the bench has no row (#2606): the sentence
    // under the table names the players who did not play.
    const goalkeepersCard = playingTimeHtml.slice(
      playingTimeHtml.indexOf('aria-labelledby="doelmannen"'),
      playingTimeHtml.indexOf('aria-labelledby="kaarten"'),
    )
    assert.match(goalkeepersCard, /<caption class="hf-visually-hidden">De doelmannen van sc Heerenveen in het seizoen/)
    assert.match(goalkeepersCard, />gespeeld<.*?>minuten<.*?>de nul</s)
    assert.match(goalkeepersCard, /<th scope="row">.*?Brandsma/s)
    assert.doesNotMatch(/<tbody>.*?<\/tbody>/s.exec(goalkeepersCard)[0], /Oosting/)
    assert.match(goalkeepersCard.replaceAll(/<[^>]*>/g, ''), /geen wedstrijden[^:]*: [^.]*Oosting/)
    assert.match(playingTimeHtml, /<form [^>]*action="\/spelers\/speeltijd\/kies"/)
    assert.doesNotMatch(playingTimeHtml, /Alle seizoenen/)
    assert.match(
      playingTimeHtml,
      /<div aria-label="Welke wedstrijden"[^>]*>.*?href="\/spelers\/speeltijd\?competitie=eredivisie"/s,
    )
    // The four key figures, and the line under them that says which seasons have line-ups,
    // from the data: the seed's season is the current one, so the line ends with "vanaf".
    const playingTimeFigures = keyFiguresOf(playingTimeHtml)
    assert.equal(playingTimeFigures.length, 4)
    assert.match(playingTimeFigures[0], /^\d+ spelers? gespeeld, in alle competities$/)
    assert.match(playingTimeFigures[1], /^\d+ keer de nul gehouden, in alle competities$/)
    assert.match(playingTimeFigures[2], /^\d+ kaarten?: \d+ geel, \d+ rood, in alle competities$/)
    assert.match(playingTimeFigures[3], /^\d+ van \d+ wedstrijden? met een opstelling, in alle competities$/)
    assert.match(
      playingTimeHtml.replaceAll(/<[^>]*>/g, ''),
      /Opstellingen kennen we (?:in|vanaf|van) [^.]*\d{4}\/\d{2}\. Van sommige seizoenen kennen we maar een deel van de wedstrijden\./,
    )
    assert.match(playingTimeHtml, closedSourcesDisclosure)
    const playingTimeLeague = await (await fetch(`${origin}/spelers/speeltijd?competitie=eredivisie`)).text()
    assert.match(keyFiguresOf(playingTimeLeague)[0], /^\d+ spelers? gespeeld, in de Eredivisie$/)
    // A season without a match record (the seed has matches of earlier seasons) keeps the
    // heading and the choices, and says so in one sentence with two links that say where they
    // go: the goals of that season, and the latest season with line-ups, which is the current
    // one.
    const noRecordSeason = seasonsAgo(1)
    const noRecordSlug = noRecordSeason.replace('/', '-')
    const noRecordPage = await fetch(`${origin}/spelers/speeltijd/${noRecordSlug}`)
    const noRecordHtml = await noRecordPage.text()
    assert.equal(noRecordPage.status, 200)
    assert.deepEqual(noRecordHtml.match(/<h1[^>]*>.*?<\/h1>/g), ['<h1 class="hf-heading-1">Speeltijd</h1>'])
    assert.match(noRecordHtml, new RegExp(`<title>Speeltijd ${noRecordSeason.replace('/', '\\/')}[^<]*</title>`))
    assert.ok(noRecordHtml.includes(`Van ${noRecordSeason} hebben we geen opstellingen of minuten.`))
    // A link of the notice has the icon of a card link inside it, so match on the address and
    // the text without the markup. The bar of Spelers has a link to the same address, so there
    // can be two: the notice is the last.
    const linkText = (href) =>
      [...noRecordHtml.matchAll(new RegExp(`<a [^>]*href="${href}"[^>]*>(.*?)</a>`, 'gs'))]
        .map((link) => link[1].replaceAll(/<[^>]*>/g, ''))
        .at(-1)
    assert.equal(linkText(`/spelers/doelpunten/${noRecordSlug}`), `Doelpunten van ${noRecordSeason}`)
    assert.equal(linkText('/spelers/speeltijd'), `Speeltijd van ${seasonOf(new Date())}`)
    assert.doesNotMatch(noRecordHtml, /<h2|aria-label="Kerngetallen"/)
    assert.match(noRecordHtml, /<form [^>]*action="\/spelers\/speeltijd\/kies"/)
    // Doelpunten of that season has no assists and no substitutes, and says so in one line with
    // a link to Speeltijd of the latest season with line-ups (#2311), which keeps the choice.
    const noRecordGoals = await (await fetch(`${origin}/spelers/doelpunten/${noRecordSlug}`)).text()
    const noRecordGoalsText = noRecordGoals.replaceAll('<!-- -->', '').replaceAll(/<[^>]*>/g, '')
    assert.ok(
      noRecordGoalsText.includes(
        `Van ${noRecordSeason} hebben we geen opstellingen, dus er staan geen assists en invallers. Bekijk Speeltijd van ${seasonOf(new Date())}.`,
      ),
    )
    assert.ok(noRecordGoals.includes('<a href="/spelers/speeltijd">Bekijk Speeltijd van '))
    assert.ok(
      (await (await fetch(`${origin}/spelers/doelpunten/${noRecordSlug}?competitie=eredivisie`)).text()).includes(
        '<a href="/spelers/speeltijd?competitie=eredivisie">Bekijk Speeltijd van ',
      ),
    )
    assert.doesNotMatch(
      noRecordGoals,
      /aria-labelledby="(?:assists|betrokken|minuten-per-doelpunt|invallers-die-scoorden)"/,
    )
    assert.equal(keyFiguresOf(noRecordGoals)[2]?.includes('strafschop'), true, 'the figures of before')
    // All seasons reads no records, so it has none of the four cards and no such line.
    assert.doesNotMatch(
      allGoalsHtml,
      /aria-labelledby="(?:assists|betrokken|minuten-per-doelpunt|invallers-die-scoorden)"/,
    )
    assert.doesNotMatch(allGoalsHtml, /geen opstellingen/)
    // There is no page for all seasons, the picker sends `alle` back to the page, and an
    // unknown season or choice of competition is "niet gevonden".
    assert.equal((await fetch(`${origin}/spelers/speeltijd/alle`)).status, 404)
    const pickedPlayingTime = await fetch(`${origin}/spelers/speeltijd/kies?seizoen=alle&competitie=eredivisie`, {
      redirect: 'manual',
    })
    assert.equal(pickedPlayingTime.status, 303)
    assert.equal(pickedPlayingTime.headers.get('location'), '/spelers/speeltijd?competitie=eredivisie')
    assert.equal((await fetch(`${origin}/spelers/speeltijd?competitie=onzin`)).status, 404)
    assert.equal((await fetch(`${origin}/spelers/speeltijd/2099-00`)).status, 404)
    assert.equal((await fetch(`${origin}/spelers/speeltijd/onzin`)).status, 404)

    // All players, all figures (#2309), a child of Speeltijd: the heading is the only h1,
    // Speeltijd stays the current item of the bar, the table has the number, the name and
    // fifteen columns, and starts on the minutes, the most first. `?sorteer=assists` starts on
    // the assists, drawn by the server. A season without a record says what Speeltijd says, and
    // the fixed address
    // goes before the season: `/spelers/speeltijd/alle` is still "niet gevonden".
    const allPlayersPage = await fetch(`${origin}/spelers/speeltijd/alle-spelers`)
    const allPlayersHtml = await allPlayersPage.text()
    assert.equal(allPlayersPage.status, 200)
    assert.deepEqual(allPlayersHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Alle spelers, alle cijfers</h1>',
    ])
    assert.match(allPlayersHtml, /<title>Alle spelers, alle cijfers \d{4}\/\d{2}[^<]*<\/title>/)
    assert.match(allPlayersHtml, /<a [^>]*aria-current="page"[^>]*href="\/spelers\/speeltijd"[^>]*>Speeltijd<\/a>/)
    // The link back has the icon of a link inside it, so match on the text without the markup.
    assert.ok(
      [...allPlayersHtml.matchAll(/<a [^>]*href="\/spelers\/speeltijd#speeltijd-per-speler"[^>]*>(.*?)<\/a>/gs)].some(
        (link) => /^Speeltijd \d{4}\/\d{2}$/.test(link[1].replaceAll(/<[^>]*>/g, '')),
      ),
    )
    assert.match(allPlayersHtml, /<form [^>]*action="\/spelers\/speeltijd\/alle-spelers\/kies"/)
    assert.equal(allPlayersHtml.match(/<th [^>]*scope="col"/g)?.length, 17)
    // The header the table is sorted on has the arrow of the order, as the only `aria-sort`.
    const sortedHeads = (html) =>
      [...html.matchAll(/<th [^>]*aria-sort="(ascending|descending)"[^>]*>(.*?)<\/th>/gs)].map(
        ([, direction, cell]) => `${cell.replaceAll(/<[^>]*>/g, '')} ${direction}`,
      )
    assert.deepEqual(sortedHeads(allPlayersHtml), ['minuten descending'])
    assert.equal(allPlayersHtml.match(/aria-sort=/g)?.length, 1)
    const allPlayersByAssists = await (await fetch(`${origin}/spelers/speeltijd/alle-spelers?sorteer=assists`)).text()
    assert.deepEqual(sortedHeads(allPlayersByAssists), ['assists descending'])
    // The link back goes to the card whose link gives this order (#2588).
    // Back to Doelpunten without an anchor: the season has no card Assists (#2707).
    assert.match(allPlayersByAssists, /href="\/spelers\/doelpunten"/)
    assert.doesNotMatch(allPlayersByAssists, /doelpunten#assists/)
    assert.equal(allPlayersByAssists.match(/aria-sort=/g)?.length, 1)
    // The cards of Speeltijd link to the table (#2310), each to the column of its own: the page
    // behind the link of the assists and the one behind Minuten start on that column.
    // There is no card Assists on Doelpunten without a list (#2707), so no link there either.
    assert.ok(!playerGoalsHtml.includes('sorteer=assists'))
    for (const [column, text, pageHtml] of [['minuten', 'Alle spelers op minuten', playingTimeHtml]]) {
      const href = `/spelers/speeltijd/alle-spelers?sorteer=${column}`
      assert.ok(
        [...pageHtml.matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gs)].some(
          ([, address, label]) => address === href && label.replaceAll(/<[^>]*>/g, '').trim() === text,
        ),
        `The page links to ${href}`,
      )
      const behind = await (await fetch(`${origin}${href}`)).text()
      assert.deepEqual(sortedHeads(behind), [`${column} descending`])
    }
    const allPlayersUnknownSort = await (await fetch(`${origin}/spelers/speeltijd/alle-spelers?sorteer=onzin`)).text()
    assert.deepEqual(sortedHeads(allPlayersUnknownSort), ['minuten descending'])
    // Without a line-up it has the goals and the cards of whoever has one (#2824).
    const noRecordAllPlayers = await (await fetch(`${origin}/spelers/speeltijd/${noRecordSlug}/alle-spelers`)).text()
    assert.ok(
      noRecordAllPlayers.includes(
        `De spelers van sc Heerenveen in het seizoen ${noRecordSeason} met een doelpunt of een kaart, in alle competities`,
      ),
    )
    assert.ok(noRecordAllPlayers.includes('Van deze wedstrijden hebben we geen opstellingen.'))
    assert.deepEqual(sortedHeads(noRecordAllPlayers), ['doelpunten descending'])
    const pickedAllPlayers = await fetch(
      `${origin}/spelers/speeltijd/alle-spelers/kies?seizoen=${noRecordSlug}&competitie=eredivisie`,
      { redirect: 'manual' },
    )
    assert.equal(pickedAllPlayers.status, 303)
    assert.equal(
      pickedAllPlayers.headers.get('location'),
      `/spelers/speeltijd/${noRecordSlug}/alle-spelers?competitie=eredivisie`,
    )
    assert.equal((await fetch(`${origin}/spelers/speeltijd/alle`)).status, 404)
    assert.equal((await fetch(`${origin}/spelers/speeltijd/alle-spelers?competitie=onzin`)).status, 404)
    assert.equal((await fetch(`${origin}/spelers/speeltijd/2099-00/alle-spelers`)).status, 404)
    assert.equal((await fetch(`${origin}/spelers/speeltijd/onzin/alle-spelers`)).status, 404)

    // The theme page Selecties of Spelers (#1889), the third one. It has no choice: no season
    // picker, no switch and no `?competitie=`. The heading is the only h1, there is no bar "Op
    // deze pagina", and the four key figures count over all seasons. The two cards are
    // Clubtopscorer per seizoen, white, which says it counts every match in its line of data
    // and links each season to Doelpunten of that season, and Meeste seizoenen in de selectie,
    // soft, in the second column. Leeftijd van de selectie (#1897) is above Meeste seizoenen in
    // de selectie, white: a chart, with its numbers as text above it and in a table behind a
    // fold.
    const playerSquadsPage = await fetch(`${origin}/spelers/selecties`)
    const playerSquadsHtml = await playerSquadsPage.text()
    assert.equal(playerSquadsPage.status, 200)
    assert.deepEqual(playerSquadsHtml.match(/<h1[^>]*>.*?<\/h1>/g), ['<h1 class="hf-heading-1">Selecties</h1>'])
    assert.match(playerSquadsHtml, /<title>Selecties sinds 1990\/91[^<]*<\/title>/)
    assert.doesNotMatch(playerSquadsHtml, /Op deze pagina|class="hf-page-shortcuts-link"|<form|competitie=/)
    assert.deepEqual(
      [...playerSquadsHtml.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id),
      ['clubtopscorer-per-seizoen', 'leeftijd-van-de-selectie', 'meeste-seizoenen-in-de-selectie'],
    )
    assert.doesNotMatch(playerSquadsHtml, /herkomst/i)
    assert.match(
      playerSquadsHtml,
      /style="grid-area:main" aria-label="De clubtopscorer van de laatste seizoenen"><section class="hf-card hf-card-shareable" aria-labelledby="clubtopscorer-per-seizoen">/,
    )
    // Leeftijd van de selectie has a chart when three players of a squad have a full birth date
    // (#1861). The seed has none, or too few, so there the card says it in one sentence and
    // keeps its anchor.
    assert.match(
      playerSquadsHtml,
      /style="grid-area:side" aria-label="De leeftijd van de selectie en de spelers met de meeste seizoenen"><section class="hf-card" aria-labelledby="leeftijd-van-de-selectie">.*?<\/h2>(?:<p>We kennen de geboortedatum van (?:de spelers van de selectie nog niet|te weinig spelers per selectie om een leeftijd te tonen)\.<\/p>|<p>De gemiddelde leeftijd op 1 september, per seizoen\. \d+,\d jaar in \d{4}\/\d{2}[,.].*?<div aria-hidden="true" class="hf-bar-chart".*?<summary>Per seizoen<\/summary>.*?)<\/section><section class="hf-card hf-card-soft" aria-labelledby="meeste-seizoenen-in-de-selectie">/s,
    )
    assert.match(playerSquadsHtml, /<p class="hf-meta hf-text-remark">In alle wedstrijden<\/p>/)
    assert.match(
      playerSquadsHtml,
      /<a href="\/spelers\/doelpunten(?:\/\d{4}-\d{2})?"><span class="hf-visually-hidden">Doelpunten van(?:<!-- -->)? <\/span><span class="hf-data-table-whole">\d{4}\/\d{2}</,
    )
    // The key figures: the players, the seasons, the countries (when the seed knows one) and
    // the longest stay.
    const playerSquadsFigures = keyFiguresOf(playerSquadsHtml)
    assert.match(playerSquadsFigures[0], /^\d+ spelers? sinds \d{4}\/\d{2}, in de selectie van een seizoen$/)
    assert.match(playerSquadsFigures[1], /^\d+ seizoen(?:en)?, met een selectie$/)
    assert.match(playerSquadsFigures.at(-1), /^\d+ seizoen(?:en)?: de langste tijd bij de club, van één speler$/)
    assert.ok(playerSquadsFigures.length >= 3 && playerSquadsFigures.length <= 4)
    assert.match(playerSquadsHtml, closedSourcesDisclosure)
    assertOneCredit(playerSquadsHtml, '/spelers/selecties')
    // The page does not read the choice of competition, so a value that is not known is no
    // reason for "niet gevonden".
    assert.equal((await fetch(`${origin}/spelers/selecties?competitie=onzin`)).status, 200)

    // The list page of the club top scorers (#2061): below Selecties, with a way back to the
    // card, the bar of Selecties, every row in the HTML of the server and no choice.
    const clubTopScorersPage = await fetch(`${origin}/spelers/selecties/clubtopscorers`)
    const clubTopScorersHtml = await clubTopScorersPage.text()
    assert.equal(clubTopScorersPage.status, 200)
    assert.deepEqual(clubTopScorersHtml.match(/<h1[^>]*>.*?<\/h1>/g), [
      '<h1 class="hf-heading-1">Clubtopscorers sinds 1990/91</h1>',
    ])
    assert.match(clubTopScorersHtml, /href="\/spelers\/selecties#clubtopscorer-per-seizoen"/)
    assert.deepEqual(barOf(clubTopScorersHtml), barOf(playerSquadsHtml))
    assert.ok([...clubTopScorersHtml.matchAll(/<th scope="row">/g)].length > 0)
    assert.doesNotMatch(clubTopScorersHtml, /<h2|competitie=/)
    assert.match(clubTopScorersHtml, closedSourcesDisclosure)
    assert.equal((await fetch(`${origin}/spelers/selecties/clubtopscorers?competitie=onzin`)).status, 200)

    // The old addresses under Statistieken are gone, with no redirect (the site is not public).
    for (const old of ['/statistieken/spelers', '/statistieken/spelers/2025-26', '/statistieken/spelers/kies']) {
      const gone = await fetch(`${origin}${old}`, { redirect: 'manual' })
      assert.equal(gone.status, 404, `${old} must be "niet gevonden"`)
    }

    // The page Tegenstanders lists every club of the made-up matches A to Z, each name a link
    // to its page, in a table with a caption and column headers with scope. The menu has it as
    // a sub-page of Wedstrijden, and it is the current one.
    const opponentsPage = await fetch(`${origin}/tegenstanders`)
    const opponentsHtml = await opponentsPage.text()
    assert.equal(opponentsPage.status, 200)
    assert.match(opponentsHtml, /<h1[^>]*>Tegenstanders<\/h1>/)
    assert.match(
      opponentsHtml,
      /<a aria-current="true" class="hf-navigation-link" href="\/wedstrijden">Wedstrijden<\/a><div class="hf-navigation-bar">.*?<a aria-current="page" class="hf-navigation-sublink" href="\/tegenstanders">Tegenstanders<\/a>/s,
    )
    assert.match(opponentsHtml, /<caption class="hf-visually-hidden">De tegenstanders van sc Heerenveen, van A tot Z/)
    assert.match(
      opponentsHtml,
      /<th scope="row"><span class="hf-player-name hf-player-name-numbered"><a class="hf-player-name-link" href="\/tegenstanders\/testdorp-fc"><(?:img|span) [^>]*class="hf-flag"[^>]*>(?:<\/span>)?<span class="hf-player-name-text"><span class="hf-player-name-given">Testdorp FC<\/span><\/span><\/a><\/span>(?:<span class="hf-visually-hidden">[^<]*<\/span>)?<\/th><td class="hf-numeric">\d+<\/td>/,
    )
    // The server sends the whole table in the given order, with plain headers: sorting is for
    // the browser, so there is no button or aria-sort yet. The columns Punten and Doelsaldo are
    // there with both choices.
    assert.doesNotMatch(opponentsHtml, /<th[^>]*aria-sort/)
    assert.doesNotMatch(opponentsHtml, /<th[^>]*scope="col"[^>]*><button/)
    assert.match(opponentsHtml, /<span class="hf-visually-hidden">punten<\/span>/)
    assert.match(opponentsHtml, /<span class="hf-visually-hidden">doelsaldo<\/span>/)
    assert.match(
      opponentsHtml,
      /punt(?:<\/span>)?(?:<!-- -->)?en(?:<!-- -->)? \(3 per winst, 1 per gelijkspel\).*?doel(?:<\/span>)?(?:<!-- -->)?saldo/,
    )
    // The line under the list says how many clubs it has, and since when. The made-up matches
    // go back to 1992/93, a season with two points for a win, and the line says that the list
    // counts three all the same.
    assert.match(opponentsHtml, /\d+ clubs, sinds \d{4}\/\d{2}\. Winst telt hier 3 punten, ook tot en met 1994\/95\./)
    // The sidebar has the cards Het makkelijkst and Het moeilijkst: a table with the first five
    // places for the clubs with five played matches, or the sentence when no club counts.
    assert.match(opponentsHtml, /<h2[^>]*id="het-makkelijkst">Het makkelijkst<\/h2>/)
    assert.match(opponentsHtml, /<h2[^>]*id="het-moeilijkst">Het moeilijkst<\/h2>/)
    assert.match(opponentsHtml, /Gemiddeld aantal punten per wedstrijd/)
    assert.match(
      opponentsHtml,
      /tegen clubs met minstens 5 gespeelde wedstrijden\. Daaraan (voldoet 1 tegenstander|voldoen \d+ tegenstanders)\.|Nog geen club met minstens 5 gespeelde wedstrijden\./,
    )
    // Without JavaScript the choice Alle, Thuis and Uit has no buttons that would do nothing,
    // and nor has the table of a card: it has its five places and no button.
    assert.doesNotMatch(opponentsHtml, /aria-pressed/)
    assert.doesNotMatch(opponentsHtml, /Toon \d+ meer/)
    assert.doesNotMatch(opponentsHtml, /Herstel naar top 5/)
    // The card Laatste zege needs the table of the newest season, so the made-up data
    // may or may not have it; if so, it has its own heading and caption, before the credit.
    if (opponentsHtml.includes('id="laatste-zege"')) {
      assert.match(opponentsHtml, /<h2[^>]*id="laatste-zege">Laatste zege<\/h2>/)
      assert.match(opponentsHtml, /Alleen wedstrijden in de Eredivisie tellen, thuis en uit samen\./)
      assert.match(opponentsHtml, /van de langste tijd sinds onze laatste zege tegen hen tot de kortste/)
      assert.ok(opponentsHtml.indexOf('id="laatste-zege"') < opponentsHtml.search(closedSourcesDisclosure))
    }
    assert.match(opponentsHtml, closedSourcesDisclosure)
    // The Eredivisie leaves out FC Maquette, whom the made-up matches meet only in the cup, and
    // the links keep the choice.
    assert.match(opponentsHtml, /href="\/tegenstanders\/fc-maquette"/)

    const leagueOpponents = await (await fetch(`${origin}/tegenstanders?competitie=eredivisie`)).text()
    assert.doesNotMatch(leagueOpponents, /fc-maquette/)
    assert.match(leagueOpponents, /<span class="hf-visually-hidden">punten<\/span>/)
    assert.match(leagueOpponents, /hf-table-legend-item.*?\spunt(<\/span>)?(<!-- -->)?en/)
    assert.match(leagueOpponents, /href="\/tegenstanders\/testdorp-fc\?competitie=eredivisie"/)
    // The bar under the menu keeps the choice, and the items of the menu itself do not.
    assert.match(
      leagueOpponents,
      /<div class="hf-navigation-bar">.*?href="\/tegenstanders\?competitie=eredivisie">Tegenstanders<\/a>/s,
    )
    assert.equal((await fetch(`${origin}/tegenstanders?competitie=onzin`)).status, 404)

    // The page of a club: its name, the summary with Totaal, Thuis and Uit, the matches, and
    // the credit. A club met in the cup only has a sentence with the choice Eredivisie, and a
    // slug that no club has is "niet gevonden".
    await addTestdorpNews(database)
    await addProefdorpStadiums(database)
    await addProefdorpNames(database)
    const clubPage = await fetch(`${origin}/tegenstanders/testdorp-fc`)
    const clubHtml = await clubPage.text()
    assert.equal(clubPage.status, 200)
    assert.match(clubHtml, /<h1[^>]*>Testdorp FC<\/h1>/)
    assert.match(clubHtml, /<h2[^>]*id="onze-uitslagen">/)
    // The card Nieuws over Testdorp FC: the newest five of the six headlines that name it, as
    // links, between the figures and the stadium, and the bar links to it.
    const newsCard = clubHtml.slice(
      clubHtml.indexOf('aria-labelledby="nieuws"'),
      clubHtml.indexOf('</section>', clubHtml.indexOf('aria-labelledby="nieuws"')),
    )
    assert.match(newsCard, /<h2[^>]*id="nieuws".*Nieuws over Testdorp/s)
    assert.deepEqual(
      [...newsCard.matchAll(/href="https:\/\/smoke\.test\/testdorp-(\d)"/g)].map((match) => match[1]),
      ['1', '2', '3', '4', '5'],
    )
    assert.doesNotMatch(newsCard, /<img|<button|Alle nieuws/)
    assert.match(clubHtml, /id="doelpuntenmakers".*id="nieuws"/s)
    assert.match(clubHtml, /href="#nieuws"/)
    // The card Toeschouwers tegen Testdorp FC: the home matches with a known number (the seed
    // has one, and the older meetings three), after the places and before Doelpuntenmakers.
    const crowdCard = clubHtml.slice(clubHtml.indexOf('aria-labelledby="toeschouwers"'))
    assert.match(crowdCard, /^[^]*?Toeschouwers tegen Testdorp/)
    assert.match(crowdCard, /Gemiddeld <strong>[\d.]+<\/strong> toeschouwers per thuiswedstrijd\./)
    assert.match(crowdCard, /Het meest: <strong>22\.000<\/strong>, in het seizoen \d{4}\/\d{2}\./)
    assert.doesNotMatch(crowdCard, /Het aantal toeschouwers is een schatting/)
    assert.match(clubHtml, /id="toeschouwers".*id="doelpuntenmakers"/s)
    assert.match(clubHtml, /href="#toeschouwers"/)
    assert.match(
      clubHtml,
      /<caption class="hf-visually-hidden">De uitslagen van sc Heerenveen tegen Testdorp FC, thuis, uit en in totaal<\/caption>/,
    )
    assert.match(
      clubHtml,
      // The rows start with their word, without an icon or an empty place (#2546).
      /<th scope="row">Thuis<\/th>.*<th scope="row">Uit<\/th>.*<tfoot><tr><th scope="row">Totaal<\/th>/,
    )
    assert.match(clubHtml, /<h2[^>]*id="wedstrijden">/)
    // The summary stands before the matches, so on a phone it is first. Testdorp FC was
    // only met in the league at home, so the stadium is ours and there is no card Stadion.
    assert.match(clubHtml, /<main[^>]*>.*id="onze-uitslagen".*id="wedstrijden".*<\/main>/s)
    assert.doesNotMatch(clubHtml, /id="stadion"/)
    // Testdorp FC has five played matches, so the sidebar has the card Doelpuntenmakers tegen
    // the club after Uitslagen geteld: the table with a caption for a screen reader. Dummy,
    // Monster, Nepper, Probeer and Proefman each scored once against it: a group of more than
    // three names on the edge is a sentence after the table (#2611). Then the line for the one
    // match without scorers and the link to all of them. Voorbeeld United has fewer matches,
    // so it has no card.
    assert.match(
      clubHtml,
      /id="uitslagen-geteld".*<h2[^>]*id="doelpuntenmakers">Doelpuntenmakers tegen Testdorp FC<\/h2>.*<caption class="hf-visually-hidden">De top 5 van de doelpuntenmakers van sc Heerenveen tegen Testdorp FC, in de Eredivisie<\/caption>(?:(?!<\/section>).)*?<\/table>(?:(?!<\/section>).)*?<p>en 5 spelers met één doelpunt<\/p>(?:(?!<\/section>).)*?Van 1 van de 5 wedstrijden kennen we de doelpuntenmakers niet\.(?:(?!<\/section>).)*?href="\/tegenstanders\/testdorp-fc\/doelpuntenmakers"/s,
    )
    // Players with the same goals share a row on the card, with a comma between the names that
    // stays with the name before it (#1861): two players share the first place.
    assert.match(clubHtml, /id="doelpuntenmakers".*<th scope="row">(?:(?!<\/th>).)*?<\/span><\/span>,<\/span> /s)
    // The page with every player who scored against the club (#727): a link back before the
    // heading, and "niet gevonden" for a club without the card.
    const scorersPage = await fetch(`${origin}/tegenstanders/testdorp-fc/doelpuntenmakers`)
    const scorersHtml = await scorersPage.text()
    assert.equal(scorersPage.status, 200)
    assert.match(
      scorersHtml,
      /href="\/tegenstanders\/testdorp-fc#doelpuntenmakers".*<h1[^>]*>Doelpuntenmakers tegen Testdorp FC<\/h1>.*spelers scoorden tegen Testdorp FC, in alle competities\..*<caption class="hf-visually-hidden">Doelpuntenmakers van sc Heerenveen tegen Testdorp FC, in de Eredivisie<\/caption>.*Dummy.*Proefman/s,
    )
    assert.equal((await fetch(`${origin}/tegenstanders/voorbeeld-united/doelpuntenmakers`)).status, 404)
    // The sidebar has the card Uitslagen geteld directly under the summary.
    assert.match(clubHtml, /id="onze-uitslagen".*<h2[^>]*id="uitslagen-geteld">Uitslagen geteld<\/h2>/s)
    // The card with the places follows it: Testdorp FC is in the table of the seasons two and
    // three years ago, as we are, so those are its rows, the newest first, and it says it
    // counts the Eredivisie alone. The season that is going on is not in it.
    assert.match(
      clubHtml,
      /id="uitslagen-geteld".*<h2[^>]*id="plek-in-de-competitie">.*?De plek van Testdorp FC en de onz.*?<\/h2>.*?<caption class="hf-visually-hidden">De plek in de competitie waarin Testdorp FC en sc Heerenveen eindigden, per seizoen<\/caption>/s,
    )
    const clubPlaces = clubHtml.slice(clubHtml.indexOf('id="plek-in-de-competitie"'))
    const placeRow = (years, ours, theirs) =>
      new RegExp(
        `<th scope="row"><a href="/wedstrijden/${seasonsAgo(years).replace('/', '-')}#eindstand"><span class="hf-visually-hidden">Eindstand van(?:<!-- -->)? </span><span class="hf-data-table-whole">${seasonsAgo(years).replace('/', '\\/')}</span></a></th><td[^>]*>${ours}</td><td[^>]*>${theirs}</td>`,
      )

    assert.match(clubPlaces, placeRow(2, 3, 12))
    assert.match(clubPlaces, placeRow(3, 5, 9))
    assert.ok(clubPlaces.indexOf(seasonsAgo(2)) < clubPlaces.indexOf(seasonsAgo(3)))
    assert.doesNotMatch(clubPlaces.slice(0, clubPlaces.indexOf('</section>')), new RegExp(`>${seasonOf(new Date())}<`))
    assert.match(clubPlaces, /Alleen de Eredivisie/)
    // Testdorp FC has five matches: the card has a bar for the matches and one for the goals,
    // each with its sentence, and with one competition no table of competitions.
    const scoreCard = clubHtml.slice(clubHtml.indexOf('id="uitslagen-geteld"'))
    const scores = scoreCard.slice(0, scoreCard.indexOf('</section>'))

    assert.match(
      scores,
      /hf-split-bar-numbers.*?\d+ gewonnen, \d+ gelijk en \d+ verloren\.<\/p>.*?>Doelpunten<\/h3>.*?>Doelpunten: \d+ voor, \d+ tegen\.<\/p>.*?<table/s,
    )
    assert.doesNotMatch(scores, />Competitie</)
    assert.doesNotMatch(clubHtml, /\d+ keer (?:gewonnen|gelijk|verloren)/)
    // Voorbeeld United was visited twice in the league, in a stadium with two names, so it has
    // the card Stadions: the older name with "t/m" and a season, the newer with "vanaf" and a
    // season, after the results.
    const stadiumClub = await (await fetch(`${origin}/tegenstanders/voorbeeld-united`)).text()
    assert.match(
      stadiumClub,
      /id="onze-uitslagen".*<h2[^>]*id="stadion">.*href="#stadion">Stadion<span class="hf-icon-tail">s<.*t\/m \d{4}\/\d{2}<.*Oud Voorbeeldpark.*vanaf \d{4}\/\d{2}<.*Voorbeeldpark/s,
    )
    assert.doesNotMatch(stadiumClub, /Zo noemt Wikipedia|De dagen zijn die van onze wedstrijden/)
    assert.match(stadiumClub, closedSourcesDisclosure)
    assert.doesNotMatch(stadiumClub, /id="doelpuntenmakers"/)
    // Voorbeeld United is only in the table of the season that is going on, so it has no season
    // in common with us that is over and no card with the places.
    assert.doesNotMatch(stadiumClub, /id="plek-in-de-competitie"/)
    assert.match(clubHtml, /Sinds \d{4}\/\d{2}/)
    assert.match(clubHtml, closedSourcesDisclosure)
    assert.match(
      clubHtml,
      /<a aria-current="page" class="hf-navigation-sublink" href="\/tegenstanders">Tegenstanders<\/a>/,
    )
    const cupClub = await (await fetch(`${origin}/tegenstanders/fc-maquette?competitie=eredivisie`)).text()
    assert.match(cupClub, /In de Eredivisie hebben we nog niet tegen deze club gespeeld\./)
    // A club with a match to come and none played: the card Wedstrijden has the match as Match
    // (the competition and round in its line, without Thuis or Uit) with no subheadings and no
    // sentence.
    const comingClub = await (await fetch(`${origin}/tegenstanders/nepstad-rangers`)).text()
    assert.match(
      comingClub,
      /<h2[^>]*id="wedstrijden">.*<ul role="list"><li><div class="hf-match">.*hf-match-when">.*?Eredivisie.*?Speelronde 4<\/span><\/p><p class="hf-match-clubs">.*?Nepstad Rangers.*?<\/p><\/div><\/li><\/ul>/s,
    )
    assert.doesNotMatch(comingClub, /<h3|nog niet tegen deze club gespeeld/)
    assert.doesNotMatch(comingClub, /id="onze-uitslagen"|id="uitslagen-geteld"|Thuis|>Uit</)
    // The seed gave it a home ground from the stadium of that match, so the sidebar has the
    // card Stadion with the name, and the credit.
    assert.match(
      comingClub,
      /<section class="hf-page-section"[^>]*aria-label="Het stadion en de bron".*id="stadion".*Nepstadion/s,
    )
    // A club with home grounds has the card Stadions with it, whatever the matches say: the
    // periods follow from the starts, the note is under the name of its line, and the
    // credit follows the card. This club has a cup tie to come and none played.
    const ownListClub = await (await fetch(`${origin}/tegenstanders/sv-proefdorp`)).text()
    assert.match(ownListClub, /<section class="hf-page-section"[^>]*aria-label="Het stadion en de bron"/)
    assert.match(
      ownListClub,
      /<h2[^>]*id="stadion">.*href="#stadion">Stadion<span class="hf-icon-tail">s<.*tot 10 aug 2019<.*Sportpark Proefdorp.*10 aug 2019 t\/m 2019\/20<.*Stadion Tijdelijk.*Proefdorp speelde tijdelijk elders\..*vanaf 2020\/21<.*Sportpark Proefdorp.*Bronnen/s,
    )
    // The same club has a list of names: "Eerder" comes from the list, with the period, and the
    // note is in the fold under it. The spellings of Wikipedia are not under the heading.
    assert.match(
      ownListClub,
      /<h1[^>]*>SV Proefdorp<\/h1><p class="hf-meta">Eerder: Proefdorp Boys t\/m 2011\/12<\/p><details.*Over de namen.*t\/m 2011\/12<.*Proefdorp Boys.*vanaf 2012\/13<.*SV Proefdorp.*de bond keurde hem goed op 5 juni 2012\./s,
    )
    assert.doesNotMatch(clubHtml, /Eerder:/)
    assert.equal((await fetch(`${origin}/tegenstanders/bestaat-niet`)).status, 404)
    // The old addresses under Statistieken are gone, with no redirect (the site is not public).
    for (const old of ['/statistieken/tegenstanders', '/statistieken/tegenstanders/testdorp-fc']) {
      assert.equal(
        (await fetch(`${origin}${old}`, { redirect: 'manual' })).status,
        404,
        `${old} must be "niet gevonden"`,
      )
    }
    assert.equal((await fetch(`${origin}/tegenstanders/testdorp-fc?competitie=onzin`)).status, 404)

    // Updates shows the versions of the build, newest first, and points feed readers to its
    // feed.
    const updatesResponse = await fetch(`${origin}/updates`)
    const updatesHtml = await updatesResponse.text()
    assert.equal(updatesResponse.status, 200)
    assert.match(updatesHtml, /<h1[^>]*>Updates<\/h1>/)
    assert.match(updatesHtml, /<link rel="alternate" type="application\/rss\+xml" href="\/updates\/feed\.xml"/)
    assert.deepEqual(
      [...updatesHtml.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(([, heading]) =>
        heading.replaceAll(/<[^>]*>|\u2060/g, ''),
      ),
      releases.map((release) => `${dateOf(release)} versie ${release.version}`),
    )

    if (releases.length === 0) {
      assert.match(updatesHtml, /We hebben nog geen versie uitgebracht\./)
    }

    // The old addresses of Updates and its feed forward for good, so old links and feed readers
    // keep working.
    for (const [from, to] of [
      ['/wat-is-er-nieuw', '/updates'],
      ['/wat-is-er-nieuw/feed.xml', '/updates/feed.xml'],
    ]) {
      const moved = await fetch(origin + from, { redirect: 'manual' })

      assert.equal(moved.status, 308, from)
      assert.equal(new URL(moved.headers.get('location') ?? '', origin).pathname, to)
    }

    await checkAnchors()
    await checkCardLinks()

    const feed = await checkFeed('https://acc.sc.heerenveen.org')

    // Every kind of response carries the headers: a page, a page from the database, robots.txt,
    // a static file, a feed, the manifest, the icons, a 404 and a page of the admin.
    for (const response of [
      home,
      sources,
      robots,
      sitemap,
      shareImageResponse,
      ...iconResponses,
      feed,
      await fetch(origin + asset),
      await fetch(`${origin}/bestaat-niet`),
      await fetch(`${origin}/beheer/inloggen`),
    ]) {
      assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow', response.url)
      assert.match(response.headers.get('content-security-policy') ?? '', /^default-src 'self';/, response.url)
      assert.match(response.headers.get('content-security-policy') ?? '', /; frame-ancestors 'none'(;|$)/, response.url)
      assert.equal(response.headers.get('x-frame-options'), 'DENY', response.url)
      assert.equal(response.headers.get('cross-origin-opener-policy'), 'same-origin', response.url)
    }

    // A page loads nothing from another domain: no script, stylesheet, font or image (editorial
    // principle 3).
    for (const [page, pageHtml] of [
      [origin, html],
      [`${origin}/bronnen`, sourcesHtml],
      [`${origin}/updates`, updatesHtml],
    ]) {
      const urls = await loadedUrls(page, pageHtml)
      assert.ok(
        urls.some((url) => url.pathname.endsWith('.woff2')),
        `${page} loads no font of our own`,
      )

      for (const url of urls) {
        assert.equal(url.origin, origin, `${page} loads ${url.href}`)
      }

      await checkLayerOrder(page, pageHtml)
    }

    assert.equal((await fetch(origin + asset)).status, 200, 'the static file is missing from the folder')

    // The 404 page is in Dutch too, not the English page of Next.js.
    const missing = await fetch(`${origin}/bestaat-niet`)
    const missingHtml = await missing.text()
    assert.equal(missing.status, 404)
    assert.match(missingHtml, /Pagina niet gevonden/)
    assert.doesNotMatch(missingHtml, /could not be found/)

    // The pages with assists, cards and clean sheets (#2526). Their made-up record comes last:
    // the checks above count on a season without one.
    await addProefkeeper(database)
    for (const [address, heading] of [
      ['wouter-proefkeeper/assists', 'Assists van'],
      ['wouter-proefkeeper/kaarten', 'Kaarten van'],
      ['wouter-proefkeeper/de-nul', 'Keer de nul van'],
    ]) {
      const listPage = await fetch(`${origin}/spelers/${address}`)
      const listHtml = await listPage.text()
      assert.equal(listPage.status, 200, address)
      assert.match(listHtml, new RegExp(`<h1[^>]*>${heading} (<!-- -->)?Wouter Proef`), address)
      assertOneCredit(listHtml, address)
    }
    assert.equal((await fetch(`${origin}/spelers/wouter-proefman/de-nul`)).status, 404)
  }),
)

// The card "Basisspelers per positie" of Spelers › Speeltijd (#2074), on a database of its own
// with a season of made-up line-ups: the pitch below Speeltijd per speler for the season, and
// for the cup, with one match, only the line and the reason.
await withEmptyDatabase((database) =>
  withServer({ database, siteEnv: 'acceptance' }, async (server) => {
    await waitUntilUp(server)

    const { close, db } = connect(database)

    try {
      await seedSeasonLineUps(db)
    } finally {
      await close()
    }

    const page = `${origin}/spelers/speeltijd/${lineUpSeasonSlug}`
    const textOf = (html) =>
      html
        .replaceAll(/<!-- -->/g, '')
        .replaceAll(/<[^>]*>/g, ' ')
        .replaceAll(/\s+/g, ' ')
    const response = await fetch(page)
    const html = await response.text()

    assert.equal(response.status, 200)
    assert.match(
      html,
      /aria-labelledby="speeltijd-per-speler">.*aria-labelledby="basisspelers-per-positie">.*aria-labelledby="formaties">/s,
    )
    assert.match(
      html,
      /style="grid-area:main" aria-label="De speeltijd per speler, de basisspelers per positie, de formaties en de cijfers van de fans"/,
    )
    assert.match(textOf(html), /2009\/10: 7 wedstrijden, 6 in de Eredivisie en 1 in de KNVB Beker\./)
    // The four key figures of the season, with "keer de nul gehouden" second, and the cards of
    // the side column in the order of the design.
    const figuresList = /<ul aria-label="Kerngetallen".*?<\/ul>/s.exec(html)?.[0] ?? ''
    assert.match(
      textOf(figuresList),
      /spelers gespeeld.*\d+ keer de nul gehouden.*kaarten: \d+ geel, \d+ rood.*\d+ van \d+ wedstrijden met een opstelling/,
    )
    assert.doesNotMatch(textOf(figuresList), /met een assist/)
    assert.deepEqual(
      [...html.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id),
      [
        'speeltijd-per-speler',
        'basisspelers-per-positie',
        'formaties',
        'minuten',
        'doelmannen',
        'kaarten',
        'negentig-minuten',
        'starters',
        'finishers',
      ],
    )
    assert.match(
      textOf(html),
      /Linksbuiten: Wim Vleugel, 5 van 7 wedstrijden, 71%\. Ook Olivier Invaller, 2 van 7, 29%/,
    )
    assert.match(html, /<details [^>]*data-hf-card-share-skip/)
    // The anchor of the card, with those every season with line-ups has (see src/anchors.ts).
    assert.deepEqual(anchorProblems(page, html, [...seasonPitchAnchors, ...publishedAnchors['/spelers/speeltijd']]), [])
    for (const id of ['assists', 'betrokken', 'invallers-die-scoorden']) {
      assert.ok(!html.includes(`aria-labelledby="${id}"`), `${id} is on Doelpunten, not here`)
    }

    // On Spelers of that season, Assists and Minuten go straight to the table of all players,
    // sorted on their column (#2588).
    const seasonPlayersHtml = await (await fetch(`${origin}/spelers/${lineUpSeasonSlug}`)).text()
    for (const column of ['assists', 'minuten']) {
      assert.ok(
        seasonPlayersHtml.includes(`href="/spelers/speeltijd/${lineUpSeasonSlug}/alle-spelers?sorteer=${column}"`),
        `Spelers of ${lineUpSeasonSlug} links to all players on ${column}`,
      )
    }

    // The three cards of the goals are on Doelpunten of that season (#2311), whose anchors are
    // every season with records, and the one that needs more records.
    const goalsPage = `${origin}/spelers/doelpunten/${lineUpSeasonSlug}`
    const goalsHtml = await (await fetch(goalsPage)).text()
    // With enough assists the card Assists has its list, and the link to all players.
    assert.match(goalsHtml, /sorteer=assists"[^>]*>/)
    assert.deepEqual(
      anchorProblems(goalsPage, goalsHtml, [...seasonInvolvementAnchors, ...publishedAnchors['/spelers/doelpunten']]),
      [],
    )
    assert.doesNotMatch(goalsHtml, /geen opstellingen, dus er staan geen assists/)
    // The left column has the cards of the players, in order, and the right one has Invallers
    // die scoorden after Strafschoppen.
    const leftColumn = goalsHtml.slice(
      goalsHtml.indexOf('style="grid-area:main"'),
      goalsHtml.indexOf('style="grid-area:side"'),
    )
    assert.deepEqual(
      [...leftColumn.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(([, id]) => id),
      ['doelpuntenmakers', 'assists', 'betrokken'],
    )
    assert.ok(
      goalsHtml.indexOf('aria-labelledby="strafschoppen"') <
        goalsHtml.indexOf('aria-labelledby="invallers-die-scoorden"'),
    )
    // Betrokken bij doelpunten (#2289): the season has 12 goals with 9 assists, so it has the
    // card, right after Assists, with the columns doelpunten, assists and doelpunten en
    // assists, and the players with six together in the order of their goals. The other
    // made-up season has too few goals, so its page has no card.
    const involvementCard = goalsHtml.slice(
      goalsHtml.indexOf('aria-labelledby="betrokken"'),
      goalsHtml.indexOf('style="grid-area:side"'),
    )
    assert.ok(goalsHtml.indexOf('aria-labelledby="assists"') < goalsHtml.indexOf('aria-labelledby="betrokken"'))
    assert.match(
      involvementCard,
      /<caption class="hf-visually-hidden">De top 5 van de spelers die bij de meeste doelpunten/,
    )
    assert.match(involvementCard, />doelpunten<.*?>assists<.*?>doelpunten en assists</s)
    assert.match(involvementCard, /Spits.*?Tussenin.*?Balafpakker.*?Voorbeeldstraat/s)
    assert.match(involvementCard, /Een doelpunt telt voor wie scoorde en een assist voor wie hem gaf/)
    // Minuten per doelpunt (#2484): a column of Doelpuntenmakers, whose card says nothing about
    // missing goals because the records have all 12, and links to all the players.
    const scorersCard = goalsHtml.slice(
      goalsHtml.indexOf('aria-labelledby="doelpuntenmakers"'),
      goalsHtml.indexOf('aria-labelledby="assists"'),
    )
    assert.match(scorersCard, />minuten per doelpunt</)
    assert.match(scorersCard, /Spits/)
    assert.doesNotMatch(textOf(scorersCard), /Minuten per doelpunt telt/)
    assert.match(scorersCard, /href="[^"]*\/alle-spelers[^"]*sorteer=minuten-per-doelpunt"/)
    const involvementLeague = await (await fetch(`${goalsPage}?competitie=eredivisie`)).text()
    assert.ok(involvementLeague.includes('aria-labelledby="betrokken"'), 'the switch must not take the card away')

    const cup = textOf(await (await fetch(`${page}?competitie=beker`)).text())

    assert.match(cup, /2009\/10, Beker: 1 wedstrijd\. Voor percentages zijn dit er te weinig\./)
  }),
)

// A card Uitslagen geteld with more scores than it shows leads to a page with all of them: for
// all seasons, and for the club, whose page the sitemap then lists (#2615). A database of its
// own, so the matches of this club change no other check.
await withEmptyDatabase((database) =>
  withServer({ database, siteEnv: 'acceptance' }, async (server) => {
    await waitUntilUp(server)

    const { close, db } = connect(database)

    try {
      await seedLongScoreList(db)
    } finally {
      await close()
    }

    const pageOf = async (path) => {
      const response = await fetch(origin + path)

      assert.equal(response.status, 200, path)

      return (await response.text()).replaceAll(/<!-- -->/g, '')
    }
    const textOf = (html) => html.replaceAll(/<[^>]*>/g, '')

    const club = await pageOf('/tegenstanders/reeksdorp-fc')
    assert.match(club, /href="\/tegenstanders\/reeksdorp-fc\/uitslagen"/)
    assert.match(textOf(club), /en 12 andere uitslagen, elk 1×.*Alle 13 uitslagen tegen Reeksdorp FC/s)

    const clubScores = await pageOf('/tegenstanders/reeksdorp-fc/uitslagen')
    assert.match(clubScores, /<h1[^>]*>Uitslagen tegen Reeksdorp FC<\/h1>/)
    assert.equal(clubScores.match(/<th scope="row">/g)?.length, 13)

    // The seed has matches of its own, so all seasons together count more scores than these.
    const all = await pageOf('/wedstrijden/resultaten/alle')
    assert.match(all, /href="\/wedstrijden\/resultaten\/alle\/uitslagen"/)
    const allScores = await pageOf('/wedstrijden/resultaten/alle/uitslagen')
    assert.ok(allScores.match(/<th scope="row">/g)?.length >= 13)

    const sitemap = await (await fetch(`${origin}/sitemap.xml`)).text()
    assert.match(sitemap, /\/tegenstanders\/reeksdorp-fc\/uitslagen<\/loc>/)
  }),
)

// On production the tables come too, with the real sources and never the test sources.
await withEmptyDatabase((database) =>
  withServer({ database, siteEnv: 'production' }, async (server, log) => {
    await waitUntilUp(server)
    assert.match(log(), /The database is up to date, with the real sources from the seed\./)

    const home = await fetch(origin)
    assert.equal(home.headers.get('x-robots-tag'), null, 'production must be indexable')
    assert.match(await home.text(), /We hebben nog geen nieuws gevonden\./)
    const robots = await (await fetch(`${origin}/robots.txt`)).text()
    assert.doesNotMatch(robots, /^Disallow: \/$/m)
    assert.match(robots, /^Sitemap: https:\/\/sc\.heerenveen\.org\/sitemap\.xml$/m)
    // Production is indexable, but the admin is not, there too.
    await checkAdmin()

    for (const { path } of pages) {
      const response = await fetch(origin + path)
      assert.equal(response.status, 200, path)
      await checkMetaTags(path, await response.text(), 'https://sc.heerenveen.org')
    }

    await checkSitemap('https://sc.heerenveen.org', { clubs: false })

    const sources = await fetch(`${origin}/bronnen`)
    const sourcesHtml = await sources.text()
    assert.equal(sources.status, 200)
    assert.match(sourcesHtml.replaceAll(/<[^>]*>/g, ''), /Leeuwarder Courant/)
    assert.doesNotMatch(sourcesHtml, /Testkrant|We hebben nog geen bronnen/)

    // The feed links to production, not to acceptance.
    await checkFeed('https://sc.heerenveen.org')
  }),
)

// A database that isn't there doesn't stop the site. The log says what is wrong, and the pages
// that read the database, the homepage and the sources page, are the error page. The error page
// is in the HTML, so it works without JavaScript. The status is 200: Next.js can't send a page
// that failed with a 5xx and the page in the HTML, so the page asks search engines to leave it
// out.
const unreachable = new URL(databaseUrl)
unreachable.hostname = '127.0.0.1'
unreachable.port = '1'

await withServer({ database: unreachable.href, siteEnv: 'acceptance' }, async (server, log) => {
  await waitUntilUp(server)
  assert.match(log(), /Could not bring the database up to date.*ECONNREFUSED/)

  const home = await fetch(origin)
  const homeHtml = await home.text()
  assert.equal(home.status, 200)
  assert.match(homeHtml, /<h1[^>]*>Er ging iets mis<\/h1>/)
  // The title template of the layout doesn't reach the page in its own segment, so the title is
  // the error title alone.
  assert.match(homeHtml, /<title>Er ging iets mis<\/title>/)
  assert.match(homeHtml, /<meta name="robots" content="noindex"\/>/)
  assert.match(homeHtml, /<a href="\/">Probeer het opnieuw<\/a>/)
  assert.doesNotMatch(homeHtml, /Laatste nieuws|Binnenkort meer/)
  assert.match(log(), /Could not read the headlines, discussions and episodes for the homepage: .*ECONNREFUSED/)

  const podcasts = await fetch(`${origin}/nieuws/podcasts?podcast=omroep-abe&pagina=2`)
  const podcastsHtml = await podcasts.text()
  assert.equal(podcasts.status, 200)
  assert.match(podcastsHtml, /<h1[^>]*>Er ging iets mis<\/h1>/)
  assert.match(podcastsHtml, /<meta name="robots" content="noindex"\/>/)
  assert.match(podcastsHtml, /<a href="\/nieuws\/podcasts\?podcast=omroep-abe&amp;pagina=2">Probeer het opnieuw<\/a>/)
  assert.match(log(), /Could not read the episodes for \/nieuws\/podcasts: .*ECONNREFUSED/)

  const archive = await fetch(`${origin}/nieuws?bron=nos&pagina=2`)
  const archiveHtml = await archive.text()
  assert.equal(archive.status, 200)
  assert.match(archiveHtml, /<h1[^>]*>Er ging iets mis<\/h1>/)
  assert.match(archiveHtml, /<meta name="robots" content="noindex"\/>/)
  assert.match(archiveHtml, /<a href="\/nieuws\?bron=nos&amp;pagina=2">Probeer het opnieuw<\/a>/)
  assert.match(log(), /Could not read the headlines for \/nieuws: .*ECONNREFUSED/)

  const sources = await fetch(`${origin}/bronnen`)
  const sourcesHtml = await sources.text()
  assert.equal(sources.status, 200)
  assert.match(sourcesHtml, /<h1[^>]*>Er ging iets mis<\/h1>/)
  assert.match(sourcesHtml, /<title>Er ging iets mis – sc Heerenveen Fansite<\/title>/)
  assert.match(sourcesHtml, /<meta name="robots" content="noindex"\/>/)
  // The link to another site has the icon for it, behind the last word and hidden from
  // assistive technology.
  assert.match(
    sourcesHtml,
    /<a href="https:\/\/forum\.heerenveen\.org">het <span class="hf-icon-word">foru<span class="hf-icon-tail">m<svg aria-hidden="true" class="hf-icon"/,
  )
  assert.match(sourcesHtml, /<a href="\/bronnen">Probeer het opnieuw<\/a>/)
  assert.match(sourcesHtml, /<a href="\/">Naar de homepage<\/a>/)
  // In the page layout, with the header and the footer.
  assert.match(sourcesHtml, /<header[^>]*>[\s\S]*<main[^>]*>[\s\S]*Er ging iets mis[\s\S]*<\/main>[\s\S]*<footer/)
  assert.doesNotMatch(sourcesHtml, /Testkrant|Onze bronnen<\/h1>/)
  assert.match(log(), /Could not read the sources for \/bronnen: .*ECONNREFUSED/)
  assert.equal(server.exitCode, null, 'the server must keep running')
})

// The chapter Fans is there without a single FANS_ line in the environment (see withServer):
// the page answers 200, the menu has Fans and the pages of the games are built.
await withEmptyDatabase((database) =>
  withServer({ database, siteEnv: 'acceptance' }, async (server) => {
    await waitUntilUp(server)
    await addWikipediaPage(database)
    const response = await fetch(`${origin}/fans`)
    const html = await response.text()

    assert.equal(response.status, 200, '/fans must answer 200 without a FANS_ line')
    assert.match(html, /<h1[^>]*>Fans<\/h1>/)
    assert.match(html, /<a [^>]*href="\/fans"[^>]*>Fans<\/a>/, 'the main menu must have Fans')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    // The way in and the games are five cards or more, and yet the pages of Fans have no bar
    // "Op deze pagina:" (#2972).
    assert.doesNotMatch(html, /Op deze pagina|class="hf-page-shortcuts-link"/, '/fans has no bar')
    // The pages of Fans with data of Wikipedia have the fold with its pages (#2168).
    for (const path of [
      '/fans',
      '/fans/foarsizzing',
      '/fans/foarsizzing/stand',
      '/fans/fjouwer',
      '/fans/utblinker',
      '/fans/utblinker/van-het-jaar',
    ]) {
      assertOneCredit(await (await fetch(`${origin}${path}`)).text(), path)
    }

    // The game Foarsizzing: a visitor sees the page, and no search engine may index it.
    const prediction = await fetch(`${origin}/fans/foarsizzing`)
    const predictionHtml = await prediction.text()

    assert.equal(prediction.status, 200, '/fans/foarsizzing must be there')
    assert.match(predictionHtml, /<h1[^>]*>Foarsizzing<\/h1>/)
    // The page of a game goes back to Fans, above the heading (#2328).
    assert.match(predictionHtml, /class="hf-page-back".*?<a href="\/fans">.*?<h1/s)
    assert.match(predictionHtml, /Voorspel de rust- en eindstand van de komende wedstrijden van sc Heerenveen\./)
    // A visitor sees one full card, the first match to come, with the way in in the card and an
    // anchor of its own (#1907, #2272): the cards of the other matches are for a supporter.
    assert.deepEqual(
      [...predictionHtml.matchAll(/<h2[^>]*id="wedstrijd-\d+"[^>]*>(.*?)<\/h2>/g)].map(([, heading]) =>
        heading.replaceAll(/<[^>]+>/g, ''),
      ),
      ['Voorspel de volgende wedstrijd: Proefstad SV'],
    )
    assert.doesNotMatch(predictionHtml, /<summary>Voorspellen/)
    // The words are in the payload of React too, so count them in the HTML: after a tag.
    assert.equal(predictionHtml.match(/>Log in om te voorspellen\. We mailen je een link/g)?.length, 1)
    assert.doesNotMatch(predictionHtml, /id="e-mail"/, 'each way in must have ids of its own card')

    // The cup match is the second to come with a kick-off, and the card on its page links to
    // its own card on the page of the game, which a supporter sees. Its page is read here,
    // after the club got its grounds (`addProefdorpStadiums`), so no cache holds the club
    // without them.
    const cupAddress = /<a class="hf-match-link" href="(\/wedstrijden\/[^"]+-sv-proefdorp)">/.exec(
      await (await fetch(`${origin}/tegenstanders/sv-proefdorp`)).text(),
    )?.[1]

    assert.ok(cupAddress, 'the cup match must have a page of its own')
    assert.match(
      await (await fetch(origin + cupAddress)).text(),
      /<a [^>]*href="\/fans\/foarsizzing#wedstrijd-\d+"[^>]*>Voorspel als (?:<span class="hf-icon-word">eerst<span class="hf-icon-tail">e|eerste)/,
    )
    // A visitor has no list of predictions and no key to the outcomes.
    assert.doesNotMatch(predictionHtml, /Jouw voorspellingen|Je voorspellingen|Zo lees je het/)
    // The page with the predictions is for a supporter: a visitor logs in and comes back.
    const predictions = await fetch(`${origin}/fans/foarsizzing/je-voorspellingen`, { redirect: 'manual' })

    assert.equal(predictions.status, 307, '/fans/foarsizzing/je-voorspellingen must ask a visitor to log in')
    assert.match(
      predictions.headers.get('location') ?? '',
      /\/fans\/inloggen\?terug=%2Ffans%2Ffoarsizzing%2Fje-voorspellingen$/,
    )
    // Beside the game a visitor sees the figures and the rules, with the way to the page of the
    // rules, and has no list of predictions, no points and no ranking (#2269).
    assert.match(predictionHtml, /<h2[^>]*>In cijfers<\/h2>/)
    assert.match(predictionHtml, /<h2[^>]*>Spelregels<\/h2>/)
    assert.match(predictionHtml, /Voorspel de rust- en de eindstand van de volgende drie wedstrijden\./)
    assert.match(predictionHtml, /href="\/fans\/foarsizzing\/spelregels"/)
    assert.doesNotMatch(predictionHtml, /Jouw voorspellingen/)
    assert.doesNotMatch(predictionHtml, /<h2[^>]*>(?:Stand|Je punten|Vorige ronde)<\/h2>/)

    const ranking = await fetch(`${origin}/fans/foarsizzing/stand`)

    assert.equal(ranking.status, 200, '/fans/foarsizzing/stand must be there')
    const rankingHtml = await ranking.text()

    assert.match(rankingHtml, /<h1[^>]*>Stand Foarsizzing<\/h1>/)
    // The link back to the game stands before the heading (#2298).
    assert.match(rankingHtml, /class="hf-page-back".*?<a href="\/fans\/foarsizzing">.*?<h1/s)
    assert.equal(prediction.headers.get('cache-control'), 'no-store')
    assert.equal(prediction.headers.get('x-robots-tag'), 'noindex, nofollow')

    // The game Uitblinker: a visitor sees the page with the way in, and no search engine may
    // index it. The empty database has no match, so there is no form.
    const rating = await fetch(`${origin}/fans/utblinker`)
    const ratingHtml = await rating.text()

    assert.equal(rating.status, 200, '/fans/utblinker must be there')
    assert.match(ratingHtml, /<h1[^>]*>Útblinker<\/h1>/)
    // A visitor sees the winners, the figures and the rules (#2683).
    assert.match(ratingHtml, /<h2[^>]*>In cijfers<\/h2>/)
    assert.match(ratingHtml, /<h2[^>]*>Spelregels<\/h2>/)
    assert.match(ratingHtml, /<h2[^>]*>Uitblinkers<\/h2>/)
    assert.doesNotMatch(ratingHtml, /type="radio"/)
    assert.equal(rating.headers.get('cache-control'), 'no-store')
    assert.equal(rating.headers.get('x-robots-tag'), 'noindex, nofollow')
    // The Uitblinkers of the year, with the running season that has no name yet.
    const yearWinners = await fetch(`${origin}/fans/utblinker/van-het-jaar`)
    const yearWinnersHtml = await yearWinners.text()

    assert.equal(yearWinners.status, 200, '/fans/utblinker/van-het-jaar must be there')
    assert.match(yearWinnersHtml, /<h1[^>]*>Útblinker van het jaar<\/h1>/)
    assert.match(yearWinnersHtml, /class="hf-page-back".*?<a href="\/fans\/utblinker">.*?<h1/s)
    assert.match(yearWinnersHtml, /<h2[^>]*>Seizoen \d{4}\/\d{2}<\/h2>/)
    assert.match(yearWinnersHtml, /Deze spelers kregen van jullie de hoogste gemiddelde cijfers:/)
    assert.match(yearWinnersHtml, /Na het seizoen/)
    assert.doesNotMatch(yearWinnersHtml, /<table/)
    assert.equal(yearWinners.headers.get('x-robots-tag'), 'noindex, nofollow')
    // The page of the Fankwis: the empty database has no quiz of this month and no archive.
    const fantest = await fetch(`${origin}/fans/fankwis`)

    assert.equal(fantest.status, 200, '/fans/fankwis must be there')
    const fantestHtml = await fantest.text()

    assert.match(fantestHtml, /<h1[^>]*>Fankwis<\/h1>/)
    assert.match(fantestHtml, /staat er geen Fankwis klaar/)
    assert.match(fantestHtml, /<h2[^>]*>Fankwis van toen<\/h2>/)
    assert.equal(fantest.headers.get('cache-control'), 'no-store')
    assert.equal(
      (await fetch(`${origin}/fans/fankwis/2003-05`)).status,
      404,
      'a month without a quiz must be "not found"',
    )
    // The page of Fan ’e tribune: the heading, what it is, the way in for a visitor, the newest
    // stories and the rules card beside it (#2275).
    const tribune = await fetch(`${origin}/fans/fan-e-tribune`)

    assert.equal(tribune.status, 200, '/fans/fan-e-tribune must be there')
    const tribuneHtml = await tribune.text()

    assert.match(tribuneHtml, /<h1[^>]*>Fan ’e tribune<\/h1>/)
    assert.match(tribuneHtml, /<h2[^>]*>Fan ’e tribune<\/h2>/)
    assert.match(tribuneHtml, /<h2[^>]*>Nieuwste stukjes<\/h2>/)
    assert.match(tribuneHtml, /href="\/fans\/fan-e-tribune\/spelregels"/)
    assert.equal(tribune.headers.get('cache-control'), 'no-store')
    // The ranking per year is gone: the old address forwards for good, and no link leads there.
    assert.doesNotMatch(fantestHtml, /href="\/fans\/(?:fantest|fankwis)\/ranglijst"/)

    const fantestRanking = await fetch(`${origin}/fans/fantest/ranglijst`, { redirect: 'manual' })

    assert.equal(fantestRanking.status, 308, '/fans/fantest/ranglijst must forward for good')
    assert.equal(new URL(fantestRanking.headers.get('location') ?? '', origin).pathname, '/fans/fankwis')
    // The old addresses of the parts of Fans are gone, and nothing forwards from them (#2303).
    for (const old of ['prognose', 'uitblinker', 'fantest', 'tribune']) {
      const gone = await fetch(`${origin}/fans/${old}`, { redirect: 'manual' })

      assert.equal(gone.status, 404, `/fans/${old} must be gone`)
    }
    // The card of the game on Fans, with its way to the page.
    assert.match(html, /<h2[^>]*>Útblinker<\/h2>/)
    assert.match(
      html,
      /<a [^>]*href="\/fans\/utblinker"[^>]*>Naar <span class="hf-icon-word">Útblinke<span class="hf-icon-tail">r</,
    )

    // The game Fjouwer: a visitor sees the card with the next match and the way in, no list of
    // players, and no search engine may index it. Fans has its card, with a link.
    const four = await fetch(`${origin}/fans/fjouwer`)
    const fourHtml = await four.text()

    assert.equal(four.status, 200, '/fans/fjouwer must be there')
    assert.match(fourHtml, /<h1[^>]*>Fjouwer<\/h1>/)
    assert.match(fourHtml, /<h2[^>]*>Jouw vier<\/h2>/)
    assert.match(fourHtml, /Log in om je vier te kiezen/)
    assert.doesNotMatch(fourHtml, /type="checkbox"/)
    assert.match(fourHtml, /<h2[^>]*>In cijfers<\/h2>/)
    assert.doesNotMatch(fourHtml, /<h2[^>]*>(?:Stand|Je punten|Vorige ronde)<\/h2>/)

    const earlierFours = await fetch(`${origin}/fans/fjouwer/eerdere-wedstrijden`)
    const earlierFoursHtml = await earlierFours.text()

    assert.equal(earlierFours.status, 200, '/fans/fjouwer/eerdere-wedstrijden must be there')
    assert.match(earlierFoursHtml, /<h1[^>]*>Eerdere wedstrijden<\/h1>/)
    assert.match(earlierFoursHtml, /Log in om je eerdere wedstrijden te zien/)

    const fourRanking = await fetch(`${origin}/fans/fjouwer/stand`)

    assert.equal(fourRanking.status, 200, '/fans/fjouwer/stand must be there')
    const fourRankingHtml = await fourRanking.text()

    assert.match(fourRankingHtml, /<h1[^>]*>Stand Fjouwer<\/h1>/)
    assert.match(fourRankingHtml, /class="hf-page-back".*?<a href="\/fans\/fjouwer">.*?<h1/s)
    // The rules are public and the same for everybody; the points of a four are not there.
    assert.match(fourHtml, /<h2[^>]*>Spelregels<\/h2>/)
    assert.match(fourHtml, /De punten komen uit de wedstrijdgegevens van de redactie\./)
    assert.doesNotMatch(fourHtml, /Eerdere wedstrijden/)
    assert.equal(four.headers.get('cache-control'), 'no-store')
    assert.equal(four.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.match(
      html,
      /<a [^>]*href="\/fans\/fjouwer"[^>]*>Naar <span class="hf-icon-word">Fjouwe<span class="hf-icon-tail">r</,
    )

    // The rules: a page for each game, for everybody. The old page with all of them forwards
    // for good to the first game (#2268).
    for (const [path, title] of [
      ['/fans/foarsizzing/spelregels', 'Spelregels Foarsizzing'],
      ['/fans/utblinker/spelregels', 'Spelregels Útblinker'],
      ['/fans/fjouwer/spelregels', 'Spelregels Fjouwer'],
      ['/fans/fan-e-tribune/spelregels', 'Spelregels Fan ’e tribune'],
    ]) {
      const rules = await fetch(`${origin}${path}`)
      const rulesHtml = await rules.text()

      assert.equal(rules.status, 200, `${path} must be there`)
      assert.match(rulesHtml, new RegExp(`<h1[^>]*>${title}</h1>`))
      assert.match(rulesHtml, /<h2[^>]*>(Zo speel je|Wat mag)<\/h2>/)
    }

    const oldRules = await fetch(`${origin}/fans/spelregels`, { redirect: 'manual' })

    assert.equal(oldRules.status, 308, '/fans/spelregels must forward for good')
    assert.equal(new URL(oldRules.headers.get('location') ?? '', origin).pathname, '/fans/foarsizzing/spelregels')
    assert.match(
      predictionHtml,
      /<a [^>]*href="\/fans\/foarsizzing\/spelregels"[^>]*>Alle <span class="hf-icon-word">spelregel<span class="hf-icon-tail">s</,
    )
  }),
)

await withServer({ database: databaseUrl, siteEnv: undefined }, async (server) => {
  const [code] = await Promise.race([once(server, 'exit'), sleep(30_000).then(() => [undefined])])
  assert.ok(code !== undefined && code !== 0, 'the server must refuse to start without SITE_ENV')
})

await withServer({ database: databaseUrl, siteEnv: 'acceptance', smtp: false }, async (server, log) => {
  const [code] = await Promise.race([once(server, 'exit'), sleep(30_000).then(() => [undefined])])
  assert.ok(code !== undefined && code !== 0, 'the server must refuse to start on acceptance without the mail settings')
  assert.match(log(), /SMTP_HOST is missing/)
})

console.log('Smoke test passed.')

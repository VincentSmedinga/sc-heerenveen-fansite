import { sql } from 'drizzle-orm'
import {
  type AnyMySqlColumn,
  boolean,
  char,
  check,
  customType,
  date,
  datetime,
  decimal,
  foreignKey,
  index,
  int,
  json,
  mediumtext,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  smallint,
  text,
  tinyint,
  unique,
  varchar,
} from 'drizzle-orm/mysql-core'

export const sourceKinds = ['news', 'podcast', 'forum', 'club', 'video'] as const

/**
 * What the importer thinks of an item: `relevant` is about sc Heerenveen and is shown,
 * `doubtful` waits for a person to look at it, `irrelevant` is not about the club. The site
 * shows only `relevant`. The other two are kept too, but the importer removes a story that is
 * wholly `irrelevant` two weeks after its feed dropped it.
 */
export const itemRelevances = ['relevant', 'doubtful', 'irrelevant'] as const

export type ItemRelevance = (typeof itemRelevances)[number]

/**
 * Whether the importer filters the items of a feed: `none` for a feed that only writes about
 * the club, `club` for a feed that writes about more, such as a regional newspaper.
 */
export const feedFilters = ['none', 'club'] as const

export type FeedFilter = (typeof feedFilters)[number]

export const consentStatuses = ['none', 'asked', 'given'] as const

export type ConsentStatus = (typeof consentStatuses)[number]

export type SourceKind = (typeof sourceKinds)[number]

/**
 * The source register: what we may show of each source. A headline, the link and the name of
 * the source are always allowed, so they have no column. Everything else is off until the
 * source has given permission (editorial principles 1 and 2), so a source with only a name, a
 * domain and a kind gets the strictest values.
 *
 * Times are UTC. `consent_date` is a calendar day, not a moment.
 */
export const sources = mysqlTable(
  'sources',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    domain: varchar('domain', { length: 253 }).notNull().unique(),
    kind: mysqlEnum('kind', sourceKinds).notNull(),
    // What the source is, in one or two sentences of our own, for the page 'Onze bronnen'.
    // Empty means no description.
    description: varchar('description', { length: 300 }),
    // The fixed name of the source in an address, such as `omroep-abe`, so that a renamed
    // source keeps its address. Empty means the source has none. Unique.
    slug: varchar('slug', { length: 100 }).unique(),
    // Where the podcast can be found on Apple Podcasts and on Spotify. Empty means it has no
    // such address.
    applePodcastsUrl: varchar('apple_podcasts_url', { length: 300 }),
    spotifyUrl: varchar('spotify_url', { length: 300 }),

    // The display policy. An intro is shown up to this many characters; 0 means no intro.
    introMaxLength: int('intro_max_length', { unsigned: true }).notNull().default(0),
    allowImage: boolean('allow_image').notNull().default(false),
    allowEmbed: boolean('allow_embed').notNull().default(false),
    // How the source wants to be credited. Empty means the name of the source.
    attribution: varchar('attribution', { length: 150 }),
    // The publisher that owns the source, such as `dpg-media` or `mediahuis`, for sources that
    // print the same article, under the same key (`items.thread_key`). Empty means the source
    // has none and is never merged with another.
    publisher: varchar('publisher', { length: 100 }),
    // Whether the source is the local paper of its publisher: of two sources with the same
    // publisher, the lists show the story of the local one when it is about a club that the
    // source follows (see `sourceClubs`) or when it follows `everyStory`, and otherwise the
    // story of the other one.
    local: boolean('local').notNull().default(false),

    // The permission: whether we asked, whether the source gave it, since when and what was
    // agreed.
    consentStatus: mysqlEnum('consent_status', consentStatuses).notNull().default('none'),
    consentDate: date('consent_date', { mode: 'string' }),
    consentNote: text('consent_note'),

    // Switches the source off without deleting it.
    enabled: boolean('enabled').notNull().default(true),
    createdAt: datetime('created_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
  },
  (table) => [
    check(
      'sources_display_needs_consent',
      sql`${table.consentStatus} = 'given' or (${table.introMaxLength} = 0 and ${table.allowImage} = false and ${table.allowEmbed} = false)`,
    ),
    check('sources_apple_podcasts_url_https', sql`${table.applePodcastsUrl} like 'https://%'`),
    check('sources_spotify_url_https', sql`${table.spotifyUrl} like 'https://%'`),
  ],
)

export type NewSource = typeof sources.$inferInsert

export type Source = typeof sources.$inferSelect

/** The most characters of the reason for hiding an item, in `items` and in `audit_log`. */
export const hiddenReasonMaxLength = 300

/**
 * The most characters a column of `items` holds. The importer skips an item that doesn't fit,
 * instead of cutting it off. A key can be 700 characters at most: that is the longest a unique
 * index over it and `source_id` allows (3072 bytes).
 */
export const itemLimits = { key: 700, threadKey: 100, title: 500, url: 2048 }

/**
 * A key that two items share only when they are the same byte for byte: a GUID is
 * case-sensitive, and so is the path of a URL, while the collation of the other tables
 * (utf8mb4_unicode_ci) ignores case and accents and would let one item overwrite another.
 */
const itemKey = customType<{ data: string }>({
  dataType: () => `varchar(${itemLimits.key}) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`,
})

/**
 * The key that ties the versions of one story together, as byte-for-byte as `itemKey`: a code
 * in a link is case-sensitive too.
 */
const threadKey = customType<{ data: string }>({
  dataType: () => `varchar(${itemLimits.threadKey}) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`,
})

// `nameKey` of a name decides which names are the same, so the database compares byte by byte.
// Twice the length of a name, since `nameKey` writes some letters as two (`þ` as `th`).
const opponentNameKey = customType<{ data: string }>({
  dataType: () => `varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`,
})

/**
 * The sources a match of the centenary book had before the book, in the order the `set` of
 * `matches.previous_sources` lists them.
 */
export const previousMatchSources = ['wikipedia', 'oude-fansite', 'redactie'] as const

export type PreviousMatchSource = (typeof previousMatchSources)[number]

// A `set`, which drizzle has no column type for: the database accepts no other value.
const previousSourceSet = customType<{ data: PreviousMatchSource[]; driverData: string }>({
  dataType: () => `set(${previousMatchSources.map((source) => `'${source}'`).join(',')})`,
  fromDriver: (value) => previousMatchSources.filter((source) => value.split(',').includes(source)),
  toDriver: (value) => value.join(','),
})

/**
 * The most characters of the reason a feed failed or waits, in `feeds` and `import_results`.
 */
export const reasonMaxLength = 300

/**
 * The feeds we read. A source can have more than one. The `ETag` and `Last-Modified` are from
 * the last time the importer read the feed and stored its items, so the source can answer that
 * nothing changed.
 *
 * The importer also keeps the health of each feed here. A run succeeded for a feed when it read
 * and stored it, or when the source said it had not changed. An error counts as a failure.
 * Waiting and a refusal by robots.txt count as neither. Times are UTC.
 */
export const feeds = mysqlTable('feeds', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  sourceId: int('source_id', { unsigned: true })
    .notNull()
    .references(() => sources.id, { onDelete: 'cascade' }),
  url: varchar('url', { length: 500 }).notNull().unique(),
  // `none`: every item of the feed is `relevant`. `club`: the importer judges each headline
  // (see `apps/importer/src/relevance.ts`). Change it with an SQL statement; the importer
  // README says how.
  filter: mysqlEnum('filter', feedFilters).notNull().default('none'),
  etag: text('etag'),
  lastModified: text('last_modified'),
  lastSuccessAt: datetime('last_success_at'),
  failuresInARow: int('failures_in_a_row', { unsigned: true }).notNull().default(0),
  lastError: varchar('last_error', { length: reasonMaxLength }),
  lastErrorAt: datetime('last_error_at'),
  // The importer leaves the feed alone until then: the source asked us to wait, or the feed
  // keeps failing.
  retryAt: datetime('retry_at'),
})

export type Feed = typeof feeds.$inferSelect

export type NewFeed = typeof feeds.$inferInsert

/**
 * What the importer stores of a news item: the headline, the link, the time of publication and
 * whether it is behind a paywall, which is no content of the source. Of a podcast episode it
 * also keeps three facts about it, which are no content either: the duration, the season and
 * the number of the episode. An intro, an image, an author or a category has no column, because
 * no source has given permission for it yet (editorial principle 2): what we may not show, we
 * do not store.
 *
 * Times are UTC. `item_key` is the GUID of the item, or its link when it has none, and is
 * unique per source.
 */
export const items = mysqlTable(
  'items',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    sourceId: int('source_id', { unsigned: true })
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    feedId: int('feed_id', { unsigned: true })
      .notNull()
      .references(() => feeds.id, { onDelete: 'cascade' }),
    key: itemKey('item_key').notNull(),
    // Ties the versions of one story together: a source that puts a story in its feed again
    // under a new headline (a live blog) gives every version a link with the same code. The
    // pages show the newest version of a thread of a source only. Empty for an item of a source
    // with no rule for it (see `apps/importer/src/read-feed.ts`): it is its own story.
    threadKey: threadKey('thread_key'),
    title: varchar('title', { length: itemLimits.title }).notNull(),
    url: varchar('url', { length: itemLimits.url }).notNull(),
    publishedAt: datetime('published_at').notNull(),
    paywalled: boolean('paywalled').notNull().default(false),
    // What the importer decided about the headline. The site shows only `relevant`. Items of a
    // feed with filter `none` are always `relevant`.
    relevance: mysqlEnum('relevance', itemRelevances).notNull().default('relevant'),
    // Facts about a podcast episode, as its feed gives them. Empty when the feed has none, and
    // for news.
    durationSeconds: int('duration_seconds', { unsigned: true }),
    seasonNumber: int('season_number', { unsigned: true }),
    episodeNumber: int('episode_number', { unsigned: true }),
    firstSeenAt: datetime('first_seen_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    lastSeenAt: datetime('last_seen_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    // Set when an editor hides the item: when, by whom and why. All three are empty for an
    // item that is shown. A hidden item is on no page of the site, and the importer leaves it
    // as it is (see `audit_log` for the history). The importer also sets them, on a new item
    // of a story that is in `hidden_stories`.
    hiddenAt: datetime('hidden_at'),
    hiddenBy: int('hidden_by', { unsigned: true }).references(() => adminUsers.id),
    hiddenReason: varchar('hidden_reason', { length: hiddenReasonMaxLength }),
    // Set when an editor puts an item on the site that the importer judged `doubtful` or
    // `irrelevant`: when and by whom. Both are empty for an item nobody approved. The importer
    // never touches them, so an approval survives every later run, whatever the filter says.
    // Hiding wins over approving.
    approvedAt: datetime('approved_at'),
    approvedBy: int('approved_by', { unsigned: true }).references(() => adminUsers.id),
  },
  (table) => [
    unique('items_source_id_item_key_unique').on(table.sourceId, table.key),
    index('items_source_id_thread_key_idx').on(table.sourceId, table.threadKey),
    // The headlines come newest first, a few at a time (#2428). With this index MariaDB reads
    // them in that order and stops when it has enough, instead of sorting every item.
    index('items_published_at_id_idx').on(table.publishedAt, table.id),
  ],
)

export type Item = typeof items.$inferSelect

/** The most characters of the subject of a row of `site_status`. */
export const siteStatusSubjectMaxLength = 40

/**
 * How the site runs (issue 3063): one row for each subject of figures, such as `memory` or
 * `backup`. The importer writes it every run and the page Site › Stand reads it. A measurement
 * that works sets `measured_at` and `value`; one that fails sets only `failed_at`, so the last
 * known value stays. The value holds figures, times and names of sources only: no path, no
 * address of the host and no secret. Times are UTC.
 */
export const siteStatus = mysqlTable('site_status', {
  subject: varchar('subject', { length: siteStatusSubjectMaxLength }).primaryKey(),
  measuredAt: datetime('measured_at'),
  failedAt: datetime('failed_at'),
  value: json('value').$type<unknown>(),
})

/**
 * The daily reports to the owner that went out (#3029): one row for each day a mail was about,
 * so a later run sends nothing for that day. `day` is the Dutch date; `sent_at` is in UTC.
 */
export const dailyReports = mysqlTable('daily_reports', {
  day: date('day', { mode: 'string' }).primaryKey(),
  sentAt: datetime('sent_at').notNull(),
})

/**
 * The mails about doubtful items (issue 2091), one row for each moment of 07:00, 15:00 and
 * 23:00 that a run of the import handled. The number is what the links in the mail hold. It
 * keeps no account and no address: every recipient gets the same lines.
 */
export const doubtfulMails = mysqlTable('doubtful_mails', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  // The moment in Dutch time, such as `2026-12-13 07:00`. Unique, so a moment has one mail.
  moment: varchar('moment', { length: 16 }).notNull().unique(),
  // Set when the moment is done: the mail went out, or there was nothing to mail. A row without
  // it is tried again by the next run. UTC.
  doneAt: datetime('done_at'),
  // Set when the mail went out to at least one account. Only then do its items count as mailed.
  sentAt: datetime('sent_at'),
})

export type DoubtfulMail = typeof doubtfulMails.$inferSelect

/**
 * The items of a mail about doubtful items: every copy of a line. `title` is the headline as it
 * was mailed, which is what makes copies one line, and what keeps a later copy of the same
 * headline out of a new mail, also when the source changes the headline of an item.
 */
export const doubtfulMailItems = mysqlTable(
  'doubtful_mail_items',
  {
    mailId: int('mail_id', { unsigned: true })
      .notNull()
      .references(() => doubtfulMails.id, { onDelete: 'cascade' }),
    itemId: int('item_id', { unsigned: true })
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: itemLimits.title }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.mailId, table.itemId] }),
    index('doubtful_mail_items_item_id_idx').on(table.itemId),
  ],
)

/**
 * The stories that an editor hid in Berichten (issue 2147), so the importer hides what comes
 * for them later too, until "Toon weer" removes the row. A story is what the site shows once
 * (see `items.thread_key`): the row has the key and one source of the story, and counts for
 * every source of the publisher of that source. An item without a key is a story of its own, to
 * which nothing is added later, so it has no row. The reason, the account and the time are
 * those of the editor; a new item gets them.
 */
export const hiddenStories = mysqlTable(
  'hidden_stories',
  {
    sourceId: int('source_id', { unsigned: true })
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    threadKey: threadKey('thread_key').notNull(),
    hiddenAt: datetime('hidden_at').notNull(),
    hiddenBy: int('hidden_by', { unsigned: true })
      .notNull()
      .references(() => adminUsers.id),
    hiddenReason: varchar('hidden_reason', { length: hiddenReasonMaxLength }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.sourceId, table.threadKey] })],
)

export type NewItem = typeof items.$inferInsert

/**
 * The most characters a column of `discussions` holds. The importer skips a discussion that
 * doesn't fit.
 */
export const discussionLimits = { lastPostedBy: 150, title: 500, url: 2048 }

/**
 * The newest discussions of a forum, as a guest sees them. The importer replaces the rows of a
 * forum in every run, so this holds no history: a discussion, a title or a screen name the
 * forum no longer shows is gone after the next run. Of a discussion we keep the address, the
 * title, the number of replies, the time of the last post and the screen name of whoever wrote
 * it, which the forum shows to a guest too. No text of a post, no avatar and nothing else of a
 * member.
 *
 * `reply_count` is the number of posts minus the opening post, as the forum counts.
 * `last_posted_by` is empty when the forum doesn't say. Times are UTC.
 */
export const discussions = mysqlTable('discussions', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  sourceId: int('source_id', { unsigned: true })
    .notNull()
    .references(() => sources.id, { onDelete: 'cascade' }),
  url: varchar('url', { length: discussionLimits.url }).notNull(),
  title: varchar('title', { length: discussionLimits.title }).notNull(),
  replyCount: int('reply_count', { unsigned: true }).notNull(),
  lastPostedAt: datetime('last_posted_at').notNull(),
  lastPostedBy: varchar('last_posted_by', { length: discussionLimits.lastPostedBy }),
})

export type Discussion = typeof discussions.$inferSelect

export type NewDiscussion = typeof discussions.$inferInsert

/**
 * The log of the import: one row for each run, kept for 30 days. `finished_at` is empty while
 * the run is busy, and stays empty when the process stopped halfway. A run that found another
 * run holding the lock did nothing but write its row.
 */
export const importRuns = mysqlTable('import_runs', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  startedAt: datetime('started_at').notNull(),
  finishedAt: datetime('finished_at'),
  lockTaken: boolean('lock_taken').notNull().default(false),
})

export type ImportRun = typeof importRuns.$inferSelect

export const importOutcomes = ['imported', 'not-modified', 'blocked-by-robots', 'wait', 'postponed', 'error'] as const

export type ImportOutcome = (typeof importOutcomes)[number]

/**
 * What a run did with each feed: the outcome, how many items were new, changed, the same or
 * skipped, and why the feed failed or was not read. The reason never holds values from a query.
 * A row goes when its run or its feed goes.
 */
export const importResults = mysqlTable('import_results', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  runId: int('run_id', { unsigned: true })
    .notNull()
    .references(() => importRuns.id, { onDelete: 'cascade' }),
  feedId: int('feed_id', { unsigned: true })
    .notNull()
    .references(() => feeds.id, { onDelete: 'cascade' }),
  outcome: mysqlEnum('outcome', importOutcomes).notNull(),
  added: int('added', { unsigned: true }).notNull().default(0),
  updated: int('updated', { unsigned: true }).notNull().default(0),
  unchanged: int('unchanged', { unsigned: true }).notNull().default(0),
  skipped: int('skipped', { unsigned: true }).notNull().default(0),
  // How many items of the feed the filter judged to be of each kind in this run, hidden items
  // included. All of them are `relevant` for a feed without a filter.
  relevant: int('relevant', { unsigned: true }).notNull().default(0),
  doubtful: int('doubtful', { unsigned: true }).notNull().default(0),
  irrelevant: int('irrelevant', { unsigned: true }).notNull().default(0),
  reason: varchar('reason', { length: reasonMaxLength }),
})

export type ImportResult = typeof importResults.$inferSelect

/**
 * The rules of robots.txt that apply to us, per origin (`https://www.lc.nl`), as JSON. The
 * fetcher keeps them for at most 24 hours (RFC 9309), so the next runs need not ask the host
 * again. A robots.txt it could not read is not kept.
 */
export const robotsTxt = mysqlTable('robots_txt', {
  origin: varchar('origin', { length: 300 }).primaryKey(),
  rules: mediumtext('rules').notNull(),
  fetchedAt: datetime('fetched_at').notNull(),
})

/**
 * The roles of the admin (issue 1156). The owner may do everything and is the only one who
 * manages the accounts; an editor may do everything else; an author writes, publishes and
 * withdraws his own articles only (issue 1159). The admin shows them as eigenaar, redacteur and
 * auteur.
 */
export const adminRoles = ['owner', 'editor', 'author'] as const

export type AdminRole = (typeof adminRoles)[number]

/** The owner and an editor: the roles that may do everything but what only the owner does. */
export const editorRoles = ['owner', 'editor'] as const satisfies readonly AdminRole[]

/** The most characters of the first name of an account. */
export const firstNameMaxLength = 50

/**
 * The accounts that may log in to the admin. There is no sign-up: the owner adds one on
 * /beheer/accounts, and the command `admin:create` makes one on the host, which is the only way
 * to make an owner. Turning one off (`disabled_at`) removes its sessions; an account is never
 * deleted, because the log refers to it. `email` is lowercase. `first_name` is shown in the
 * admin only, never on the public site, and is empty for an account of before issue 1156 until
 * the owner fills it in. `conflict_mail` is whether an owner or an editor gets the mail about
 * a difference with Wikipedia, and `doubtful_mail` whether they get the one about doubtful
 * items; an author gets neither. Times are UTC.
 */
export const adminUsers = mysqlTable('admin_users', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  email: varchar('email', { length: 254 }).notNull().unique(),
  role: mysqlEnum('role', adminRoles).notNull(),
  firstName: varchar('first_name', { length: firstNameMaxLength }).notNull().default(''),
  conflictMail: boolean('conflict_mail').notNull().default(true),
  doubtfulMail: boolean('doubtful_mail').notNull().default(false),
  createdAt: datetime('created_at')
    .notNull()
    .default(sql`(UTC_TIMESTAMP())`),
  disabledAt: datetime('disabled_at'),
})

export type AdminUser = typeof adminUsers.$inferSelect

/**
 * The links that were mailed to log in, until they are used or expire. Only an account that
 * exists gets a row. The table keeps the SHA-256 of the token, never the token itself, so a
 * copy of the database logs nobody in. Times are UTC.
 */
export const adminLoginLinks = mysqlTable('admin_login_links', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  userId: int('user_id', { unsigned: true })
    .notNull()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  expiresAt: datetime('expires_at').notNull(),
  // The code of 6 digits that goes in the same mail, for logging in where the link can't
  // open (the app on a Home Screen has a cookie jar of its own). `ref_hash` is the SHA-256
  // of a random reference that only the page "verstuurd" knows, and `code_hash` the SHA-256
  // of that reference and the code, so the code is bound to its request and a copy of the
  // database can't guess it. Both are empty for a link of before the codes.
  // `failed_attempts` counts the wrong codes; at 5 the code stops working.
  refHash: varchar('ref_hash', { length: 64 }).unique(),
  codeHash: varchar('code_hash', { length: 64 }),
  failedAttempts: int('failed_attempts', { unsigned: true }).notNull().default(0),
})

/**
 * The sessions of the admin, on the server. The cookie holds a random token and nothing else;
 * the table keeps its SHA-256. A session is valid for 9 days after `last_seen_at` and for 14
 * days after `created_at`, whichever ends first. Times are UTC.
 */
export const adminSessions = mysqlTable('admin_sessions', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  userId: int('user_id', { unsigned: true })
    .notNull()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  createdAt: datetime('created_at').notNull(),
  lastSeenAt: datetime('last_seen_at').notNull(),
})

/**
 * The passes for the whole site on acceptance (#302), one per browser that logged in there.
 * Like `adminSessions`, the cookie holds a random token and the table keeps its SHA-256. A pass
 * is valid for 30 days after `last_seen_at` and for 180 days after `created_at`, whichever ends
 * first. Other environments keep this table empty. Times are UTC.
 */
export const adminAccessPasses = mysqlTable('admin_access_passes', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  userId: int('user_id', { unsigned: true })
    .notNull()
    .references(() => adminUsers.id, { onDelete: 'cascade' }),
  createdAt: datetime('created_at').notNull(),
  lastSeenAt: datetime('last_seen_at').notNull(),
})

/**
 * The requests for a login link of the last 15 minutes, for the rate limit: how many for one
 * address and how many for the whole site. It keeps the SHA-256 of the address and the time,
 * for known and unknown addresses alike, and no IP address. Rows older than 15 minutes are
 * removed with the next request. Times are UTC.
 */
export const adminLoginAttempts = mysqlTable(
  'admin_login_attempts',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    addressHash: varchar('address_hash', { length: 64 }).notNull(),
    attemptedAt: datetime('attempted_at').notNull(),
  },
  (table) => [
    index('admin_login_attempts_address_hash_attempted_at_idx').on(table.addressHash, table.attemptedAt),
    index('admin_login_attempts_attempted_at_idx').on(table.attemptedAt),
  ],
)

/** The most characters of a screen name of a supporter (issue 1446). */
export const screenNameMaxLength = 20

/** The most characters of the reason why the editors blocked the account of a supporter. */
export const blockReasonMaxLength = 500

/**
 * The accounts of supporters, for the chapter Fans (issue 1446). They are apart from the
 * accounts of the admin: a supporter is never in `admin_users` and never reaches /beheer. An
 * account exists only after its address was confirmed with the link or the code in the mail.
 * `screen_name` is what other supporters see, `screen_name_key` its normalised form (see
 * screen-name.ts in the site), unique, so two names that look the same can't both exist.
 * `email` is lowercase and is never shown to anyone else. `in_rankings` is whether the name is
 * in the tables of the games. `remind_by_email` is whether the supporter chose a reminder by
 * e-mail the day before a match (off until the supporter turns it on, issue 1459).
 * `last_visit_on` is a day, not a time. `unused_mail_sent_at` is when the one mail went out
 * that says the account was not used for two years and goes in 30 days (issue 1460); a visit
 * empties it. `disabled_at` and `disabled_reason` are whether and why the editors blocked the
 * account; the shared code of the login calls that turned off.
 * `screen_name_edited_by_editors` is set when the editors changed the screen name (issue 1458),
 * until Mijn account has told the supporter once. The site keeps no IP address, browser, real
 * name, birth date or place. Times are UTC.
 */
export const supporters = mysqlTable('supporters', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  screenName: varchar('screen_name', { length: screenNameMaxLength }).notNull(),
  screenNameKey: varchar('screen_name_key', { length: 40 }).notNull().unique(),
  email: varchar('email', { length: 254 }).notNull().unique(),
  inRankings: boolean('in_rankings').notNull().default(true),
  remindByEmail: boolean('remind_by_email').notNull().default(false),
  createdAt: datetime('created_at')
    .notNull()
    .default(sql`(UTC_TIMESTAMP())`),
  lastVisitOn: date('last_visit_on', { mode: 'string' }),
  unusedMailSentAt: datetime('unused_mail_sent_at'),
  screenNameChangedAt: datetime('screen_name_changed_at'),
  disabledAt: datetime('disabled_at'),
  disabledReason: varchar('disabled_reason', { length: blockReasonMaxLength }),
  screenNameEditedByEditors: boolean('screen_name_edited_by_editors').notNull().default(false),
  // How often the supporter sent or changed a story on `storySendsOn`, the day in Dutch time
  // (#2230). It is apart from the stories, so deleting one gives no new room.
  storySendsOn: date('story_sends_on', { mode: 'string' }),
  storySends: int('story_sends', { unsigned: true }).notNull().default(0),
})

export type Supporter = typeof supporters.$inferSelect

/**
 * The SHA-256 of the address of a blocked account that was closed, and the moment (issue
 * 1458), so a blocked supporter can't sign up again with the same address. It holds nothing
 * else: no name, no number and no reason. A row older than 12 months is removed at the next
 * sign-up; the owner can remove one earlier. It has no key to `supporters`: the account is
 * gone.
 * Times are UTC.
 */
export const supporterBlockedAddresses = mysqlTable(
  'supporter_blocked_addresses',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    addressHash: varchar('address_hash', { length: 64 }).notNull().unique(),
    blockedAt: datetime('blocked_at').notNull(),
  },
  (table) => [index('supporter_blocked_addresses_blocked_at_idx').on(table.blockedAt)],
)

/**
 * The links and codes that were mailed to supporters, until they are used or expire, like
 * `admin_login_links`. A row is one of two things. A login link has `supporter_id`. A sign-up
 * has no account yet: it holds the address, the screen name and its normalised form that were
 * asked for, and the account is made only when the link or the code is used. So a sign-up that
 * is never confirmed leaves nothing behind once the row is removed, 15 minutes later, and its
 * screen name is not taken in the meantime. A row without an account, with the SHA-256 of an
 * address and an empty name, is the decoy of a login for an address without an account, so a
 * wrong code counts down the same (see log-in.ts in the site); it can never be used. The table
 * keeps the SHA-256 of the token and of the code, never the token or the code. Times are UTC.
 */
export const supporterLoginLinks = mysqlTable(
  'supporter_login_links',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
    userId: int('supporter_id', { unsigned: true }).references(() => supporters.id, { onDelete: 'cascade' }),
    expiresAt: datetime('expires_at').notNull(),
    refHash: varchar('ref_hash', { length: 64 }).unique(),
    codeHash: varchar('code_hash', { length: 64 }),
    failedAttempts: int('failed_attempts', { unsigned: true }).notNull().default(0),
    email: varchar('email', { length: 254 }),
    screenName: varchar('screen_name', { length: screenNameMaxLength }),
    screenNameKey: varchar('screen_name_key', { length: 40 }),
  },
  (table) => [
    check(
      'supporter_login_links_login_or_sign_up',
      sql`(${table.userId} IS NOT NULL AND ${table.email} IS NULL AND ${table.screenName} IS NULL AND ${table.screenNameKey} IS NULL) OR (${table.userId} IS NULL AND ${table.email} IS NOT NULL AND ${table.screenName} IS NOT NULL AND ${table.screenNameKey} IS NOT NULL)`,
    ),
  ],
)

/**
 * The requests of supporters to change the address of their account (issue 1452), until the
 * link or the code that went to the new address is used, or expires 15 minutes later. The
 * address of the account changes only when that happens, so `email` is the new address that
 * was asked for. A request for an address that has an account already is a row too, with a
 * code hash that no code matches and a token that nobody gets, so the page and the tries of a
 * code are the same as for any other address; no mail goes out for it. The table keeps the
 * SHA-256 of the token and of the code, never the token or the code. Times are UTC.
 */
export const supporterEmailChanges = mysqlTable('supporter_email_changes', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  supporterId: int('supporter_id', { unsigned: true })
    .notNull()
    .references(() => supporters.id, { onDelete: 'cascade' }),
  email: varchar('email', { length: 254 }).notNull(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  refHash: varchar('ref_hash', { length: 64 }).unique(),
  codeHash: varchar('code_hash', { length: 64 }),
  failedAttempts: int('failed_attempts', { unsigned: true }).notNull().default(0),
  expiresAt: datetime('expires_at').notNull(),
})

/**
 * The sessions of supporters, on the server, like `admin_sessions`. The cookie `fans-sessie`
 * holds a random token and nothing else; the table keeps its SHA-256. Times are UTC.
 */
export const supporterSessions = mysqlTable('supporter_sessions', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
  userId: int('supporter_id', { unsigned: true })
    .notNull()
    .references(() => supporters.id, { onDelete: 'cascade' }),
  createdAt: datetime('created_at').notNull(),
  lastSeenAt: datetime('last_seen_at').notNull(),
})

/**
 * The requests of supporters for a mail, for the limits, like `admin_login_attempts`. A row
 * with `address_hash` is a request for one address, signing up and logging in together; it is
 * removed after 15 minutes. A row without one is a sign-up for the ceiling of the whole site,
 * which counts per hour, and is removed after an hour: it holds a time and nothing else. No IP
 * address. Times are UTC.
 */
export const supporterLoginAttempts = mysqlTable(
  'supporter_login_attempts',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    addressHash: varchar('address_hash', { length: 64 }),
    attemptedAt: datetime('attempted_at').notNull(),
  },
  (table) => [
    index('supporter_login_attempts_address_hash_attempted_at_idx').on(table.addressHash, table.attemptedAt),
    index('supporter_login_attempts_attempted_at_idx').on(table.attemptedAt),
  ],
)

export const auditActions = [
  'item.hide',
  'item.show',
  'item.approve',
  'item.unapprove',
  'article.create',
  'article.update',
  'article.publish',
  'article.unpublish',
  'match.edit',
  'match.undo',
  'match.caught-up',
  'match.differs',
  'match.take-over',
  'match.keep',
  'match.add',
  'match.delete',
  'stadium.save',
  'stadium.reset',
  'club-name.save',
  'club-name.reset',
  'player.stats-differ',
  'player.stats-take-over',
  'player.stats-keep',
  'player.add',
  'player.edit',
  'player.remove',
  'player.field-take-over',
  'player.field-keep',
  'person.edit',
  'person.merge',
  'account.create',
  'account.edit',
  'account.disable',
  'account.enable',
  'club.edit',
  'ground.create',
  'ground.edit',
  'ground-name.save',
  'home-ground.save',
  'gap.mark',
  'gap.renew',
  'gap.unmark',
  'club.merge',
  'supporter.rename',
  'supporter.block',
  'supporter.unblock',
  'supporter.forget-address',
  'quiz.create',
  'quiz.edit',
  'quiz.publish',
  'squad.mark-complete',
  'squad.unmark-complete',
  'quote.add',
  'quote.remove',
  'forum-thread.set',
  'story.approve',
  'story.reject',
  'story.remove',
  'referee.edit',
  'referee.merge',
  'report.hide',
  'report.show',
  'staff.add',
  'staff.edit',
  'staff.remove',
  'theme.black-on',
  'theme.black-off',
] as const

export type AuditAction = (typeof auditActions)[number]

/**
 * The most characters the `detail` of a row of `audit_log` holds. A longer text is cut off with
 * an ellipsis before it is stored.
 */
export const auditDetailMaxLength = 1000

/**
 * What the admin did, one row per action, written by the one function `recordAction` in the
 * database package and never changed or removed: no code updates or deletes a row, and a test
 * keeps it so. It keeps who (the id of the account, not the address), when (UTC), what, which
 * item, article, match or club and the reason. `item_id` is the number of an item for an
 * `item.` action, of an article for an `article.` action, of a match for a `match.` action and
 * of a club for a `stadium.` or `club-name.` action, of a fan's story for a `story.` action:
 * the action says which. It has no foreign
 * key, so the row stays when an item is deleted. `reason` is empty for an action that has
 * none, such as showing an item again. `detail` says what changed, for the actions that change
 * values: the part of a match and the values before and after, or for a `stadium.` or
 * `club-name.` action the numbers of lines. It holds nothing else of the request.
 *
 * `user_id` is empty for a line the importer writes: it has no account, which the log shows as
 * "de import". The importer writes `item.hide` for a new item of a story that an editor hid
 * (issue 2147), with the reason of the editor. The `match.caught-up` and `match.differs`
 * actions are only ever written by the importer. `match.take-over` and `match.keep` are the
 * decision about a
 * difference between Wikipedia and an entry: an editor decides in the admin, the command
 * `import:changes` decides without an account, and the importer takes Wikipedia over after
 * seven days with `match.take-over`, also without one. `player.stats-differ` is a player
 * whose goals in the match records differ from the squad table of Wikipedia, with his number
 * in `item_id`: the importer wrote it when the table had new numbers (without an account), and
 * the admin when a record was saved as `klaar`. Since issue 974 such a difference is a row in
 * `player_stat_differences` and nothing writes this action any more. `player.stats-take-over`
 * and `player.stats-keep` are the decision of an editor about such a row, with the player in
 * `item_id`. `player.add`, `player.edit` and `player.remove` are a player the editors added to
 * the squad of a season, changed or took out of it (issue 1020), with the player in `item_id`
 * and what changed in `detail`. `player.field-take-over` and `player.field-keep` are the
 * decision of an editor about a value of the import for a field the editors set (a row of
 * `player_field_differences`, issue 1022), with the player in `item_id`. `person.edit` is a
 * line or a country the editors gave a person on the work list of the admin (issue 1053), with
 * the person in `item_id` and what changed in `detail`. `person.merge` is two persons the
 * editors made one in the admin (issue 977), with the person that stays in `item_id`; `detail`
 * names both persons, what moved and the values that went, so the merge can be undone by hand.
 * `gap.mark`, `gap.renew` and `gap.unmark` are an editor marking a gap as not available,
 * checking it again today, or taking the mark away (issue 1308), with the person in
 * `item_id`; the import writes `gap.unmark` too, without an account, when it finds the fact.
 * `club.merge` is two clubs the editors made one in the admin (issue 1345), with the club that
 * stays in `item_id`; `detail` names both clubs and what moved, so the merge can be undone by
 * hand. `supporter.rename`, `supporter.block` and `supporter.unblock` are the editors changing
 * the screen name of a supporter, blocking the account or lifting the block (issue 1458), with
 * the number of the account in `item_id` and, for a block, the reason in `reason`; the old and
 * the new name and the address are never in the log. `supporter.forget-address` is the owner
 * removing the hash of an address that was blocked, with the number of that row in `item_id`.
 * `squad.mark-complete` and `squad.unmark-complete` are the editors marking the squad of a
 * season as complete or taking that back (issue 1675), with the year the season starts in
 * `item_id` and the season in `detail`. `quote.add` and `quote.remove` are an editor adding or
 * taking away a quote of a forum member at a match (issue 2187; deleting a match writes a
 * `quote.remove` for each of its quotes too), and `forum-thread.set` an
 * editor setting, changing or emptying the link to the thread of a match, all with the match in
 * `item_id`. `detail` has the text, the screen name and the address of a quote, and for the
 * thread the address before and after, so a quote that is gone can be found. `report.hide` and
 * `report.show` are an editor taking the written report of a match off the site or putting it
 * there again (issue 2881), with the match in `item_id`, no reason and no `detail`: nothing of
 * the text goes in the log. `staff.add`, `staff.edit` and `staff.remove` are an editor
 * adding, changing or removing a member of the staff of a season (issue 3050), with the row of
 * `season_staff` in `item_id` and the name, the function and the season in `detail`.
 * `theme.black-on` and `theme.black-off` are the owner switching the black theme of the site
 * on, or giving it another last day, and off again (issue 3081), with the number of the one
 * row of `black_theme` in `item_id` and, for on, the last day in `detail`. A theme that ends
 * by itself writes nothing.
 */
export const auditLog = mysqlTable(
  'audit_log',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    createdAt: datetime('created_at').notNull(),
    userId: int('user_id', { unsigned: true }).references(() => adminUsers.id),
    action: mysqlEnum('action', auditActions).notNull(),
    itemId: int('item_id', { unsigned: true }).notNull(),
    reason: varchar('reason', { length: hiddenReasonMaxLength }),
    detail: varchar('detail', { length: auditDetailMaxLength }),
  },
  (table) => [index('audit_log_item_id_idx').on(table.itemId)],
)

export type AuditLogRow = typeof auditLog.$inferSelect

/**
 * Whether the site has its black theme (issue 3081): at most one row, with `id` 1. Without a
 * row it is off. `last_day` is the last day, by the Dutch calendar, on which it is still on; a
 * row whose day has passed means off too, so the theme never stays on by accident.
 */
export const blackTheme = mysqlTable('black_theme', {
  id: int('id', { unsigned: true }).primaryKey(),
  lastDay: date('last_day', { mode: 'string' }).notNull(),
  /** The short text in the bar under the menu, empty for no bar. */
  message: varchar('message', { length: 300 }).notNull().default(''),
})

/** The most characters a column of `articles` holds. The admin checks them before it stores. */
export const articleLimits = { author: 100, intro: 300, slug: 80, title: 120 }

/**
 * The articles of our own editors. A visitor sees an article on `/redactie/<slug>` and the
 * newest one as a card on the homepage, once `published_at` is set and has passed. Empty
 * `published_at` is a draft: it is on no page, and withdrawing an article empties it again.
 * Nothing is deleted.
 *
 * `body` is the text as Tiptap's JSON, checked against the list of what an article may hold in
 * `packages/shared/src/article-document.ts`: paragraphs, headings of level 2, lists with
 * bullets, bold, italic and links. Until 4 November 2026 it was a small text format; the
 * conversion is `article-body-migration.ts`. A `mediumtext` holds 16 MB, far more than an
 * article needs; the admin sets the real limit. `author` is the name next to the article, such
 * as "de redactie". `created_by` is the account that put the article in, as a number, never an
 * address. `updated_by` is the account that changed the article last, whatever the change was
 * (an edit, publishing or withdrawing), and is set together with `updated_at`. Accounts are
 * turned off and never deleted, so the foreign keys keep the people behind every article known.
 *
 * `slug` has lowercase letters, digits and single hyphens (the check ignores the collation,
 * which would let capitals through) and is unique, so an address never goes to two articles.
 * Times are UTC; whoever updates an article sets `updated_at` and `updated_by` as well.
 */
export const articles = mysqlTable(
  'articles',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    slug: varchar('slug', { length: articleLimits.slug }).notNull().unique(),
    title: varchar('title', { length: articleLimits.title }).notNull(),
    intro: varchar('intro', { length: articleLimits.intro }).notNull(),
    body: mediumtext('body').notNull(),
    author: varchar('author', { length: articleLimits.author }).notNull(),
    publishedAt: datetime('published_at'),
    createdAt: datetime('created_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    updatedAt: datetime('updated_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    createdBy: int('created_by', { unsigned: true })
      .notNull()
      .references(() => adminUsers.id),
    updatedBy: int('updated_by', { unsigned: true })
      .notNull()
      .references(() => adminUsers.id),
  },
  (table) => [
    check('articles_slug_format', sql`${table.slug} regexp '(?-i)^[a-z0-9]+(-[a-z0-9]+)*$'`),
    index('articles_published_at_idx').on(table.publishedAt),
  ],
)

export type Article = typeof articles.$inferSelect

export type NewArticle = typeof articles.$inferInsert

/**
 * Every version of the text of an article: a snapshot of `title`, `slug`, `intro`, `body` and
 * `author` each time an editor creates or edits the article, and nothing else. Version 1 is the
 * article as first saved, and the newest version equals the article itself. Publishing and
 * withdrawing change no text and make no version (the log of the admin has them), and neither
 * does a save that changed nothing. The numbers run 1, 2, 3 per article without gaps, and the
 * unique key keeps two versions from sharing one.
 *
 * `saved_at` is UTC and `saved_by` is the account, as a number. The one function
 * `recordVersion` in the site writes it, in the same transaction as the change, and nothing
 * updates or deletes a row: a test keeps it so. The one exception is the conversion of `body`
 * to JSON (`article-body-migration.ts`), which changes only that column. An article that is
 * only changed with SQL keeps
 * no versions.
 */
export const articleVersions = mysqlTable(
  'article_versions',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    articleId: int('article_id', { unsigned: true })
      .notNull()
      .references(() => articles.id),
    version: int('version', { unsigned: true }).notNull(),
    title: varchar('title', { length: articleLimits.title }).notNull(),
    slug: varchar('slug', { length: articleLimits.slug }).notNull(),
    intro: varchar('intro', { length: articleLimits.intro }).notNull(),
    body: mediumtext('body').notNull(),
    author: varchar('author', { length: articleLimits.author }).notNull(),
    savedAt: datetime('saved_at').notNull(),
    savedBy: int('saved_by', { unsigned: true })
      .notNull()
      .references(() => adminUsers.id),
  },
  (table) => [unique('article_versions_article_id_version_unique').on(table.articleId, table.version)],
)

export type ArticleVersion = typeof articleVersions.$inferSelect

/**
 * The competitions of a match. `Play-offs Conference League` is the match or two that decide
 * the ticket for the second qualifying round after the league season, from 2020/21. `Play-offs
 * Europa League` is the same for the Europa League, before 2020/21. `Europa League` holds the
 * matches of the Europa League that sc Heerenveen played in 2009/10 and 2012/13. `Johan
 * Cruijff Schaal` is the one match for the shield of 2009, and `Play-offs Champions League` the
 * play-offs of 2008 for a ticket to the qualifying round of the Champions League: the two
 * matches against Ajax and the two against NAC Breda that followed them.
 *
 * The six after `Play-offs Europa League` are the competitions of the old matches, from 1990 to
 * 2007, named as they were called then (the Europa League did not exist yet): `Eerste divisie`
 * (1991/92 and 1992/93), `Champions League` (2000/01), `Europacup II` (1998/99), `UEFA Cup`
 * (2002/03 to 2006/07, and 2007/08 and 2008/09 from Wikipedia), `Intertoto Cup` (1995 to 2003,
 * the summer tournament) and `Play-offs UEFA Cup` (2005/06). `Nacompetitie` is the play-offs
 * for promotion of 1992/93, which took us up to the Eredivisie.
 */
export const competitions = [
  'Eredivisie',
  'KNVB Beker',
  'Play-offs Conference League',
  'Europa League',
  'Play-offs Europa League',
  'Eerste divisie',
  'Champions League',
  'Europacup II',
  'UEFA Cup',
  'Intertoto Cup',
  'Play-offs UEFA Cup',
  'Johan Cruijff Schaal',
  'Play-offs Champions League',
  'Nacompetitie',
] as const

/**
 * Where a match comes from: `wikipedia` is the import of the Dutch Wikipedia, and
 * `oude-fansite` the import of the matches of the old fansite, 1990 to 2007, and `redactie` a
 * match the editors added themselves, with the source they took it from (`source_line`).
 * `jubileumboek` is a match of the files of the centenary book, which a step of
 * `import:old-site` writes: the archive and Wikipedia leave it alone. Each import reads, writes
 * and removes only the matches of its own source, so no import touches a match of the editors.
 * The one exception is the step of the centenary book, which takes over matches of the archive,
 * of Wikipedia and of the editors.
 */
export const matchDataSources = ['wikipedia', 'oude-fansite', 'redactie', 'jubileumboek'] as const

export type Competition = (typeof competitions)[number]

/**
 * The competitions of Europe. The play-offs for them are matches against Dutch clubs, so they
 * are not here (#1282).
 */
export const europeanCompetitions: readonly Competition[] = [
  'Champions League',
  'Europa League',
  'Europacup II',
  'Intertoto Cup',
  'UEFA Cup',
]

export type MatchDataSource = (typeof matchDataSources)[number]

/**
 * The sources of the old matches, 1990 to 2020: the archive of the old fansite and the files of
 * the centenary book. The site treats a match of either the same way: its time may be
 * unknown, it has the counts and the ratings of the old fansite, and the credit names the
 * archive.
 */
export const oldMatchSources: readonly MatchDataSource[] = ['oude-fansite', 'jubileumboek']

/**
 * Whether a match is one of `oldMatchSources`. The centenary book also writes over matches of
 * Wikipedia and of the editors, so for a match of the book what it came from before
 * (`previousSources`) says it: an old one came from the archive, or the book added it.
 */
export const isOldMatch = ({
  dataSource,
  previousSources,
}: {
  dataSource: MatchDataSource
  previousSources: null | readonly PreviousMatchSource[]
}) =>
  oldMatchSources.includes(dataSource) &&
  (dataSource === 'oude-fansite' || previousSources === null || previousSources.includes('oude-fansite'))

/**
 * The competitions the squad table has numbers for. The play-offs are not in it, so they have
 * no rows in `player_season_stats`.
 */
export const statsCompetitions = ['Eredivisie', 'KNVB Beker'] as const

export type StatsCompetition = (typeof statsCompetitions)[number]

/**
 * Where a match stands: `scheduled` is still to be played (with or without a time), `played`
 * has a result, `postponed` was called off and has no new date yet, `cancelled` was called
 * off and will not be played any more (the importer decides that once the season is over),
 * `result_unknown` was played but nobody recorded the result: it has a date and a club and
 * no score, no half-time and no attendance (#1622).
 */
export const matchStatuses = ['scheduled', 'played', 'postponed', 'cancelled', 'result_unknown'] as const

export type MatchStatus = (typeof matchStatuses)[number]

/**
 * The most characters a column of `matches` holds. The importer checks them before it
 * stores.
 */
export const matchLimits = {
  attendance: 150000,
  dateText: 60,
  forumThread: 300,
  note: 255,
  opponent: 100,
  referee: 100,
  round: 60,
  season: 7,
  sourceLine: 255,
  stadium: 150,
}

/**
 * The most characters the Wikipedia page of a player or a club holds, in `players`,
 * `match_goals` and `clubs`.
 * A title on Wikipedia is up to 255 bytes, so a longer one is not a page we keep.
 */
export const wikipediaPageMaxLength = 255

/** The most characters a column of `clubs` and `club_names` holds. */
export const clubLimits = { name: matchLimits.opponent, slug: 80 }

/**
 * A page title on Wikipedia, compared byte for byte: `Go Ahead Eagles` and `Go ahead eagles`
 * are two pages there, while the collation of the other tables (utf8mb4_unicode_ci) would
 * treat them as one.
 */
const articleTitle = customType<{ data: string }>({
  dataType: () => `varchar(${wikipediaPageMaxLength}) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`,
})

/**
 * In `source_clubs`: the `local` source goes first for every story of its publisher, whatever
 * the headlines name, such as the Leeuwarder Courant among the papers of Mediahuis. Not the
 * name of a club.
 */
export const everyStory = '*'

/**
 * The clubs that a regional source follows: names like `matches.opponent` has them, the same
 * as in `item_clubs` ("N.E.C.", "Vitesse"). Of an article that two sources of one publisher
 * have, the source that is `local` is shown only when a headline of the article names one of
 * these clubs (see `isShownOnce` in `queries.ts`), or always when it follows `everyStory`. A
 * source with no rows follows no club. The seed fills the table from the register
 * (`realSources`); the rows go with their source.
 */
export const sourceClubs = mysqlTable(
  'source_clubs',
  {
    sourceId: int('source_id', { unsigned: true })
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    club: varchar('club', { length: matchLimits.opponent }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.sourceId, table.club] })],
)

export type NewSourceClub = typeof sourceClubs.$inferInsert

export type SourceClub = typeof sourceClubs.$inferSelect

/**
 * The professional clubs a headline names, other than sc Heerenveen: one row for each club of
 * each item, with the club as `matches.opponent` has its name (the pages of a club find it
 * through `clubs.name` and `club_names`). The importer fills it for every item it stores, also
 * for a feed without a filter, and works it out again from the title each time the item comes
 * by, so a new title gives new rows (see `clubsNamed` in `apps/importer/src/relevance.ts`). The
 * rows go with their item. It holds names of clubs only, no text of the source.
 */
export const itemClubs = mysqlTable(
  'item_clubs',
  {
    itemId: int('item_id', { unsigned: true })
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    club: varchar('club', { length: matchLimits.opponent }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.itemId, table.club] }), index('item_clubs_club_idx').on(table.club)],
)

export type ItemClub = typeof itemClubs.$inferSelect

export type NewItemClub = typeof itemClubs.$inferInsert

/** The most characters a Q-number of Wikidata holds (`Q15943430`), and the most of a label. */
export const wikidataLimits = { id: 20, label: 255 }

/**
 * Where the country of a club comes from (#1264): the editors in the admin (`manual`, which the
 * importer never replaces) or Wikidata.
 */
export const clubCountrySources = ['manual', 'wikidata'] as const

/** Who set the home grounds of a club (#1298), as `clubCountrySources` does for the country. */
export const clubHomeGroundSources = ['manual', 'wikidata'] as const

/**
 * Where the Wikidata number of a club comes from (#1341): the article of the club on Wikipedia
 * (`wikipedia`), a search for an article with the name of the club (`name`, "op naam
 * gevonden", which nobody checked), or the editors in the admin (`manual`, which the importer
 * never changes).
 */
export const clubWikidataSources = ['wikipedia', 'name', 'manual'] as const

export type ClubCountrySource = (typeof clubCountrySources)[number]

export type ClubHomeGroundSource = (typeof clubHomeGroundSources)[number]

export type ClubWikidataSource = (typeof clubWikidataSources)[number]

/**
 * The clubs sc Heerenveen played against. One club is one article on the Dutch Wikipedia:
 * `wikipedia_page` is the title of that article, after any redirects (unique where there is
 * one), and a club that is named in more than one way is still one row. The titles that lead
 * to the article, such as `AZ Alkmaar` for `AZ (voetbalclub)`, are in `club_pages`. `slug` is
 * the fixed name in an address, with lowercase letters, digits and single hyphens (the check
 * ignores the collation, which would let capitals through); it is unique and never changes
 * when the name does. `name` is the name of the newest season we have of the club; the other
 * names it was written with are in `club_names`. Times are UTC.
 */
export const clubs = mysqlTable(
  'clubs',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    slug: varchar('slug', { length: clubLimits.slug }).notNull().unique(),
    name: varchar('name', { length: clubLimits.name }).notNull(),
    wikipediaPage: articleTitle('wikipedia_page').unique(),
    // The item of Wikidata of the club (#1264), read from its article. Empty for a club without
    // an article or an item.
    wikidataId: varchar('wikidata_id', { length: wikidataLimits.id }).unique(),
    // Where that number came from (#1341). Empty when the club has no number.
    wikidataSource: mysqlEnum('wikidata_source', clubWikidataSources),
    // When the importer looked for an article with the name of the club to find a number
    // (#1341), or when the editors took the number away. It does not search again after that.
    wikidataSearchedAt: datetime('wikidata_searched_at'),
    // The country of the club now (#1264): the code in capitals (`NL`, or `GB-WLS` for
    // a country of the United Kingdom, #1277, so six characters), and
    // where it came from. Both are empty for a club whose country we do not know.
    country: varchar('country', { length: 6 }),
    countrySource: mysqlEnum('country_source', clubCountrySources),
    // The country of the item (`P17`) as Wikidata gave it, also when it is not in the list of
    // countries: the importer warns about that one. Empty when Wikidata gave none.
    countryItemId: varchar('country_item_id', { length: wikidataLimits.id }).references(() => wikidataItems.id),
    // When the importer read the item of the club. It does not ask about a club that was read.
    wikidataReadAt: datetime('wikidata_read_at'),
    // When the importer read the home grounds (`P115`) of the item of the club (#1298). It does
    // not ask about a club that was read.
    stadiumsReadAt: datetime('stadiums_read_at'),
    // Who set the home grounds in `club_home_grounds`. `manual`: the editors, so the importer
    // leaves the club alone. Empty: nobody did, so the importer may write them.
    homeGroundsSource: mysqlEnum('home_grounds_source', clubHomeGroundSources),
    createdAt: datetime('created_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    // The colour the editors chose for the club (#1677): `#rrggbb`, or `none` for no colour.
    // Empty: the list in `club-colours.ts` decides. The importer never writes it.
    colourChoice: varchar('colour_choice', { length: 7 }),
  },
  (table) => [
    check('clubs_slug_format', sql`${table.slug} regexp '(?-i)^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check('clubs_colour_format', sql`${table.colourChoice} regexp '(?-i)^(none|#[0-9a-f]{6})$'`),
  ],
)

export type Club = typeof clubs.$inferSelect

export type NewClub = typeof clubs.$inferInsert

/**
 * The other names of a club, as Wikipedia writes them in the matches (`N.E.C.` for `NEC`). A
 * name belongs to one club, so it is unique; the club's own `name` is not repeated here. The
 * rows go with their club.
 */
export const clubNames = mysqlTable('club_names', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  clubId: int('club_id', { unsigned: true })
    .notNull()
    .references(() => clubs.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: clubLimits.name }).notNull().unique(),
})

export type ClubName = typeof clubNames.$inferSelect

export type NewClubName = typeof clubNames.$inferInsert

/**
 * The titles of Wikipedia articles that belong to a club: its own article, and the titles that
 * redirect to it (`AZ Alkmaar` is a redirect to `AZ (voetbalclub)`). The importer asks
 * Wikipedia once whether a title is a redirect, and this table is how it remembers the answer:
 * a title that is here costs no request. A title belongs to one club, so it is the primary key,
 * and the rows go with their club.
 */
export const clubPages = mysqlTable('club_pages', {
  page: articleTitle('page').primaryKey(),
  clubId: int('club_id', { unsigned: true })
    .notNull()
    .references(() => clubs.id, { onDelete: 'cascade' }),
})

export type ClubPage = typeof clubPages.$inferSelect

export type NewClubPage = typeof clubPages.$inferInsert

/**
 * Where the name of a person comes from: the sort key of the article, a guess, the list of the
 * importer, or the editors, who filled it in in the admin (`redactie`, issue 1020).
 */
export const personNameSources = ['sort_key', 'guess', 'manual', 'redactie'] as const

export type PersonNameSource = (typeof personNameSources)[number]

/** The longest slug of the address of a player's page (`/spelers/<slug>`). */
export const personSlugLength = 100

/** The most characters the columns with the name of a person hold. */
export const personNameLimits = { familyName: 150, familyNamePrefix: 30, givenName: 100, name: 255 }

/** The four lines of a player, and the lines of a person too (`persons.line`). */
export const playerPositions = ['doelman', 'verdediger', 'middenvelder', 'aanvaller'] as const

export type PlayerPosition = (typeof playerPositions)[number]

/**
 * Where the line of a person comes from, from strong to weak (#1052): the editors or our own
 * list (`manual`), Wikidata, the table of players of the old fansite (`old-site`) and the squad
 * lists of the seasons. A stronger source replaces a weaker one, never the other way round.
 */
export const personLineSources = ['wikidata', 'squad', 'manual', 'old-site'] as const

export type PersonLineSource = (typeof personLineSources)[number]

/**
 * Where the country of a person comes from (#1051), from strong to weak (#1052, #1289): the
 * editors in the admin (`manual`), the one country he plays for on Wikidata (`wikidata-sport`,
 * `P1532`), the country of his birth place (`wikidata-birth`), his first nationality
 * (`wikidata`), the flag in the list of players (`list`), the table of players of the old
 * fansite (`old-site`) and the squad lists (`squad`). A stronger source replaces a weaker one,
 * never the other way round. The order of the values in the column says nothing: the new ones
 * are at the end, so no row changes.
 */
export const personCountrySources = [
  'manual',
  'wikidata',
  'list',
  'squad',
  'old-site',
  'wikidata-sport',
  'wikidata-birth',
] as const

export type PersonCountrySource = (typeof personCountrySources)[number]

/**
 * How exact a birth date is: a day, a month (the first of it is stored) or a year (1 January).
 */
export const birthDatePrecisions = ['day', 'month', 'year'] as const

export type BirthDatePrecision = (typeof birthDatePrecisions)[number]

/**
 * Where the date of death of a person came from (#1147): `wikidata` from `P570`, `manual` a
 * year the editors filled in. The importer never replaces `manual`.
 */
export const deathDateSources = ['wikidata', 'manual'] as const

export type DeathDateSource = (typeof deathDateSources)[number]

/**
 * Where the birth date of a person came from (#1164): `wikidata` from `P569`, `manual` a year
 * or a day the editors filled in. The importer never replaces `manual`.
 */
export const birthDateSources = ['wikidata', 'manual'] as const

export type BirthDateSource = (typeof birthDateSources)[number]

/**
 * The name of an item of Wikidata that a person points at: a country, a place or a position
 * (#898). `id` is the Q-number (`Q29999`) and `label` the Dutch name of the item, or the
 * English one when it has no Dutch name. The importer reads an item once, so it never asks
 * again about a Q-number that is here. The data are CC0
 * (https://creativecommons.org/publicdomain/zero/1.0/).
 */
export const wikidataItems = mysqlTable('wikidata_items', {
  id: varchar('id', { length: wikidataLimits.id }).primaryKey(),
  label: varchar('label', { length: wikidataLimits.label }).notNull(),
})

/**
 * The places an item of Wikidata is in (#1278): for each item the importer followed on its way
 * from a club to a country of the United Kingdom, the Q-numbers of its headquarters (`P159`)
 * and of the places it lies in (`P131`), in the order of Wikidata, separated by commas and
 * empty when it has none. The importer asks about an item once, so a second run follows the
 * chain from here and asks nothing. The data are CC0.
 */
export const wikidataPlaces = mysqlTable('wikidata_places', {
  id: varchar('id', { length: wikidataLimits.id }).primaryKey(),
  parentIds: text('parent_ids').notNull(),
})

/**
 * The country of a place (#1289): for each birth place the importer asked about, the Q-number
 * of its country (`P17`), or empty when the item has none. The importer asks about a place
 * once, so a second run and the reading of every person again ask nothing about it. The data
 * are CC0.
 */
export const wikidataPlaceCountries = mysqlTable('wikidata_place_countries', {
  id: varchar('id', { length: wikidataLimits.id }).primaryKey(),
  countryId: varchar('country_id', { length: wikidataLimits.id }),
})

export type NewWikidataItem = typeof wikidataItems.$inferInsert

export type WikidataItem = typeof wikidataItems.$inferSelect

/** The most characters the editors can write in the hints for a biography (#2507). */
export const biographyHintsMaxLength = 2000

/**
 * A person who scored a goal or stood in the squad of a match, ours or an opponent's: one row
 * for each article about a player on the Dutch Wikipedia, with an `id` that never changes. The
 * `wikipedia_page` is the title of the article after the redirects, with the addition between
 * brackets when it has one (`Johnny Jansen (1975)`), so two titles that redirect to the same
 * article are one person. A title without an article (a red link) is a person too, under the
 * title as it stands. `person_pages` keeps every title that leads to the person, and the
 * `person_id` of `match_goals`, `match_appearances` (a player of the opponent) and `players`
 * points here. A person who is deleted leaves them without a person; the importer finds the
 * person again by the title.
 *
 * A person the editors made in the admin for a player without an article has no
 * `wikipedia_page` (issue 1020): his name, with the source `redactie`, is all there is. He has
 * no row in `person_pages`, and the importer never asks Wikidata about him. He gets a title
 * when the editors give his player one.
 */
export const persons = mysqlTable('persons', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  wikipediaPage: articleTitle('wikipedia_page').unique(),
  // The name, kept when the importer reads the article (#715), or filled in by the editors
  // (#1020). All five are empty until then.
  // `name` is the title without the addition between brackets ("Joost van Aken"). `given_name`
  // is empty for a person with one name ("Dinho"), `family_name_prefix` for a name without
  // "van", "van der" and the like, and the three parts with a space between them give `name`.
  name: varchar('name', { length: personNameLimits.name }),
  givenName: varchar('given_name', { length: personNameLimits.givenName }),
  familyNamePrefix: varchar('family_name_prefix', { length: personNameLimits.familyNamePrefix }),
  familyName: varchar('family_name', { length: personNameLimits.familyName }),
  nameSource: mysqlEnum('name_source', personNameSources),
  // What the importer reads from Wikidata (#898), once for each person. All are empty until
  // `wikidata_read_at` is set, and stay empty for a person without an article or an item.
  // `wikidata_id` is the Q-number and `wikipedia_page_id` the number of the article on the
  // Dutch Wikipedia. `birth_date` is a day, or the first of the month or of the year when
  // `birth_date_precision` says that is all Wikidata knows. A birth date of a living player is
  // a personal datum: it stays in the database and the site shows it only after a decision of
  // its own. `line` is the line (`playerPositions`) and `line_source` where it came from.
  wikidataId: varchar('wikidata_id', { length: wikidataLimits.id }).unique(),
  wikipediaPageId: int('wikipedia_page_id', { unsigned: true }),
  birthDate: date('birth_date', { mode: 'string' }),
  birthDatePrecision: mysqlEnum('birth_date_precision', birthDatePrecisions),
  // Where the birth date came from (#1164), as `death_date_source`: the editors fill in a year
  // or a day with the source `manual`, which the importer never replaces.
  birthDateSource: mysqlEnum('birth_date_source', birthDateSources),
  birthPlaceId: varchar('birth_place_id', { length: wikidataLimits.id }).references(() => wikidataItems.id),
  // The date of death (#1147), as `birth_date` is kept: a day, or the first of the month or of
  // the year when `death_date_precision` says that is all we know. All three are empty for a
  // person without one. The site shows the year only. The editors fill in a year with the
  // source `manual`; the importer never replaces it.
  deathDate: date('death_date', { mode: 'string' }),
  deathDatePrecision: mysqlEnum('death_date_precision', birthDatePrecisions),
  deathDateSource: mysqlEnum('death_date_source', deathDateSources),
  line: mysqlEnum('line', playerPositions),
  lineSource: mysqlEnum('line_source', personLineSources),
  // What an editor wrote down for the introduction of the person (#2507), one hint on each
  // line. It is never public: only the admin and the introductions commands read it. No import
  // writes it, and a merge keeps the lines of both persons (`mergedPersonValues`). Empty is
  // NULL.
  biographyHints: text('biography_hints'),
  // The country of the person (#1051): the code in capitals (`NL`, or `GB-WLS`, six
  // characters at most, #1277), and where it came from. Both are empty for a person whose
  // country we do not know. It is the country of the player in every season: `players.country`
  // is only shown for a row without a person, or whose person has no country (#1287).
  country: varchar('country', { length: 6 }),
  countrySource: mysqlEnum('country_source', personCountrySources),
  // The country of his birth place (#1289): the `P17` of the item of the place, a row of
  // `wikidata_items`. It is a fact next to `country`, which is the one the site shows.
  birthCountryId: varchar('birth_country_id', { length: wikidataLimits.id }).references(() => wikidataItems.id),
  // When the importer last stored the countries he plays for and his birth country (#1289),
  // so the command that reads every person once again knows who is done.
  countryFactsReadAt: datetime('country_facts_read_at'),
  wikidataReadAt: datetime('wikidata_read_at'),
  // The title is that of the English Wikipedia: the player has no Dutch article (#1043). The
  // importer never asks the Dutch Wikipedia or Wikidata about such a title.
  englishTitle: boolean('english_title').notNull().default(false),
  // The name of the address of his page, `/spelers/<slug>` (#1079): set by
  // `updatePlayerAddresses` for a person with a row in `players`, empty for every other. Every
  // slug he ever had, this one among them, is in `person_slugs`.
  slug: varchar('slug', { length: personSlugLength }).unique(),
})

export type NewPerson = typeof persons.$inferInsert

export type Person = typeof persons.$inferSelect

/**
 * The titles of Wikipedia articles that belong to a person: the title of the article itself,
 * and the titles that redirect to it (`Alfred Finnbogason` leads to `Alfreð Finnbogason`). The
 * importer asks Wikipedia once about a title and this table is how it remembers the answer, as
 * `club_pages` does for the clubs: a title that is here costs no request. A title belongs to
 * one person, so it is the primary key, and the rows go with their person.
 */
export const personPages = mysqlTable('person_pages', {
  page: articleTitle('page').primaryKey(),
  personId: int('person_id', { unsigned: true })
    .notNull()
    .references(() => persons.id, { onDelete: 'cascade' }),
})

export type NewPersonPage = typeof personPages.$inferInsert

export type PersonPage = typeof personPages.$inferSelect

/**
 * Every name the address of the page of a person ever had (#1079): his slug of now and the old
 * ones, so an old address leads to the page of now. A slug belongs to one person, so it is the
 * primary key. A merge moves the slugs of the person that goes to the one that stays, and the
 * rows go with their person.
 */
export const personSlugs = mysqlTable(
  'person_slugs',
  {
    slug: varchar('slug', { length: personSlugLength }).primaryKey(),
    personId: int('person_id', { unsigned: true })
      .notNull()
      .references(() => persons.id, { onDelete: 'cascade' }),
  },
  (table) => [check('person_slugs_slug_format', sql`${table.slug} regexp '(?-i)^[a-z0-9]+(-[a-z0-9]+)*$'`)],
)

export type PersonSlug = typeof personSlugs.$inferSelect

/**
 * The nationalities of a person (`P27` on Wikidata), in the order Wikidata lists them:
 * `position` counts from 0. The rows go with their person. The country is a row of
 * `wikidata_items`, so "all Dutch players" is a query without JSON.
 */
export const personNationalities = mysqlTable(
  'person_nationalities',
  {
    personId: int('person_id', { unsigned: true })
      .notNull()
      .references(() => persons.id, { onDelete: 'cascade' }),
    position: smallint('position', { unsigned: true }).notNull(),
    itemId: varchar('item_id', { length: wikidataLimits.id })
      .notNull()
      .references(() => wikidataItems.id),
  },
  (table) => [primaryKey({ columns: [table.personId, table.position] }), unique().on(table.personId, table.itemId)],
)

/**
 * The countries a person plays for (`P1532` on Wikidata, #1289), in the order Wikidata lists
 * them: `position` counts from 0. Nothing for a person without one. The rows go with their
 * person.
 */
export const personSportCountries = mysqlTable(
  'person_sport_countries',
  {
    personId: int('person_id', { unsigned: true })
      .notNull()
      .references(() => persons.id, { onDelete: 'cascade' }),
    position: smallint('position', { unsigned: true }).notNull(),
    itemId: varchar('item_id', { length: wikidataLimits.id })
      .notNull()
      .references(() => wikidataItems.id),
  },
  (table) => [primaryKey({ columns: [table.personId, table.position] }), unique().on(table.personId, table.itemId)],
)

export type NewPersonNationality = typeof personNationalities.$inferInsert

export type PersonNationality = typeof personNationalities.$inferSelect

/**
 * The positions of a person (`P413` on Wikidata), in the order Wikidata lists them:
 * `position` counts from 0. The rows go with their person.
 */
export const personPositions = mysqlTable(
  'person_positions',
  {
    personId: int('person_id', { unsigned: true })
      .notNull()
      .references(() => persons.id, { onDelete: 'cascade' }),
    position: smallint('position', { unsigned: true }).notNull(),
    itemId: varchar('item_id', { length: wikidataLimits.id })
      .notNull()
      .references(() => wikidataItems.id),
  },
  (table) => [primaryKey({ columns: [table.personId, table.position] }), unique().on(table.personId, table.itemId)],
)

export type NewPersonPosition = typeof personPositions.$inferInsert

export type PersonPosition = typeof personPositions.$inferSelect

/** The most characters a column of the stadium tables holds. The admin checks them first. */
export const stadiumLimits = { name: 100, note: 200, place: 100, postcode: 12, street: 150 }

/** Where the place and coordinates of a stadium come from, as `clubCountrySources` does. */
export const stadiumPlaceSources = ['manual', 'wikidata'] as const

export type StadiumPlaceSource = (typeof stadiumPlaceSources)[number]

/** The most characters a column of the referee tables holds; a spelling is a match's text. */
export const refereeLimits = { name: 100 }

/**
 * A referee is a person of its own (#2240): a name in three parts and a country, a code of
 * `@fansite/shared/countries`, empty while we don't know it. The family name is never empty.
 * How a source writes the name is in `referee_spellings`.
 */
export const referees = mysqlTable(
  'referees',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    givenName: varchar('given_name', { length: refereeLimits.name }),
    familyNamePrefix: varchar('family_name_prefix', { length: refereeLimits.name }),
    familyName: varchar('family_name', { length: refereeLimits.name }).notNull(),
    country: varchar('country', { length: 6 }),
  },
  (table) => [check('referees_family_name_not_empty', sql`char_length(${table.familyName}) > 0`)],
)

export type NewReferee = typeof referees.$inferInsert

export type Referee = typeof referees.$inferSelect

/**
 * Every spelling we know of the name of a referee, each pointing to one referee. The collation
 * ignores capitals and accents, so two spellings that differ only there are one. The rows go
 * with their referee.
 */
export const refereeSpellings = mysqlTable(
  'referee_spellings',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    spelling: varchar('spelling', { length: refereeLimits.name }).notNull().unique(),
    refereeId: int('referee_id', { unsigned: true })
      .notNull()
      .references(() => referees.id, { onDelete: 'cascade' }),
  },
  (table) => [index('referee_spellings_referee_id_idx').on(table.refereeId)],
)

export type NewRefereeSpelling = typeof refereeSpellings.$inferInsert

export type RefereeSpelling = typeof refereeSpellings.$inferSelect

/**
 * A stadium is the ground itself and nothing else (#1297): a club that moves plays in another
 * stadium, and a stadium that is renamed gets another name in `stadium_names`. A name is not
 * unique, because two grounds can have had the same name in different times. `wikidata_id` is
 * the item of Wikidata, empty for a ground we have no item for. The place and the coordinates
 * come from Wikidata (`place_source` is `wikidata`) or from the editors (`manual`), and the
 * importer leaves all three alone for a `manual` stadium; they are empty together with their
 * source. The street and the postcode are always the editors'.
 */
export const stadiums = mysqlTable(
  'stadiums',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    wikidataId: varchar('wikidata_id', { length: wikidataLimits.id }).unique(),
    place: varchar('place', { length: stadiumLimits.place }),
    latitude: decimal('latitude', { precision: 9, scale: 6 }),
    longitude: decimal('longitude', { precision: 9, scale: 6 }),
    placeSource: mysqlEnum('place_source', stadiumPlaceSources),
    street: varchar('street', { length: stadiumLimits.street }),
    postcode: varchar('postcode', { length: stadiumLimits.postcode }),
  },
  (table) => [
    check(
      'stadiums_coordinates_in_a_pair',
      sql`(${table.latitude} is null and ${table.longitude} is null) or (${table.latitude} is not null and ${table.longitude} is not null)`,
    ),
  ],
)

export type NewStadium = typeof stadiums.$inferInsert

export type Stadium = typeof stadiums.$inferSelect

/**
 * The names a stadium has had, in order: `position` counts from 0. A name starts with a season
 * (`start_season`, such as `1994/95`, counting as 1 July of that year) or with a day
 * (`start_day`), never both, and only the first name may have no start, as `club_name_periods`.
 * A match is linked to a stadium by a name the stadium has had on the day of the match (see
 * `findStadium`). `note` is a short text of our own. The rows go with their stadium.
 */
export const stadiumNames = mysqlTable(
  'stadium_names',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    stadiumId: int('stadium_id', { unsigned: true })
      .notNull()
      .references(() => stadiums.id, { onDelete: 'cascade' }),
    position: smallint('position', { unsigned: true }).notNull(),
    name: varchar('name', { length: stadiumLimits.name }).notNull(),
    startSeason: varchar('start_season', { length: 7 }),
    startDay: date('start_day', { mode: 'string' }),
    note: varchar('note', { length: stadiumLimits.note }),
  },
  (table) => [
    unique('stadium_names_stadium_id_position_unique').on(table.stadiumId, table.position),
    index('stadium_names_name_idx').on(table.name),
    check('stadium_names_one_start', sql`${table.startSeason} is null or ${table.startDay} is null`),
    check(
      'stadium_names_start_season_format',
      sql`${table.startSeason} is null or ${table.startSeason} regexp '^[0-9]{4}/[0-9]{2}$'`,
    ),
    check(
      'stadium_names_start_after_first',
      sql`${table.position} = 0 or ${table.startSeason} is not null or ${table.startDay} is not null`,
    ),
  ],
)

export type NewStadiumName = typeof stadiumNames.$inferInsert

export type StadiumName = typeof stadiumNames.$inferSelect

/**
 * The grounds a club has played its home matches on, in order, with the same start as a name.
 * sc Heerenveen is no opponent and is not in `clubs`, so its rows have an empty `club_id`: a
 * UNIQUE key does not stop a second row with an empty club, so the code keeps one series, in
 * a transaction (`replaceHomeGrounds`). A neutral ground has no row: a match points to its own
 * stadium, and a ground that belongs to neither club is a stadium without a home club.
 */
export const clubHomeGrounds = mysqlTable(
  'club_home_grounds',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    clubId: int('club_id', { unsigned: true }).references(() => clubs.id, { onDelete: 'cascade' }),
    stadiumId: int('stadium_id', { unsigned: true })
      .notNull()
      .references(() => stadiums.id, { onDelete: 'restrict' }),
    position: smallint('position', { unsigned: true }).notNull(),
    startSeason: varchar('start_season', { length: 7 }),
    startDay: date('start_day', { mode: 'string' }),
    note: varchar('note', { length: stadiumLimits.note }),
  },
  (table) => [
    unique('club_home_grounds_club_id_position_unique').on(table.clubId, table.position),
    index('club_home_grounds_stadium_id_idx').on(table.stadiumId),
    check('club_home_grounds_one_start', sql`${table.startSeason} is null or ${table.startDay} is null`),
    check(
      'club_home_grounds_start_season_format',
      sql`${table.startSeason} is null or ${table.startSeason} regexp '^[0-9]{4}/[0-9]{2}$'`,
    ),
    check(
      'club_home_grounds_start_after_first',
      sql`${table.position} = 0 or ${table.startSeason} is not null or ${table.startDay} is not null`,
    ),
  ],
)

export type ClubHomeGround = typeof clubHomeGrounds.$inferSelect

export type NewClubHomeGround = typeof clubHomeGrounds.$inferInsert

/** The most characters a column of `club_name_periods` holds. The admin checks them first. */
export const clubNamePeriodLimits = { name: clubLimits.name, note: 200 }

/**
 * The names a club has had, as the editors keep them in the admin: for display only. The
 * importer decides the name in the heading and the slug, and finds a renamed club through
 * `club_names`, which gets every name saved here. A club with rows here has its own list: its
 * page says "Eerder" from it, and the lists of matches show the name of the season. The rows
 * are in order: `position` counts from 0. A name starts with a season (`start_season`, such as
 * `2012/13`, counting as 1 July of that year) or with a day (`start_day`), never both, and the
 * next name decides where it ends. Only the first name may have no start. `note` is a short
 * text of our own, such as when the KNVB approved the name. The rows go with their club, and a
 * test of the database package keeps the rules of a row.
 */
export const clubNamePeriods = mysqlTable(
  'club_name_periods',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    clubId: int('club_id', { unsigned: true })
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    position: smallint('position', { unsigned: true }).notNull(),
    name: varchar('name', { length: clubNamePeriodLimits.name }).notNull(),
    startSeason: varchar('start_season', { length: matchLimits.season }),
    startDay: date('start_day', { mode: 'string' }),
    note: varchar('note', { length: clubNamePeriodLimits.note }),
  },
  (table) => [
    unique('club_name_periods_club_id_position_unique').on(table.clubId, table.position),
    check('club_name_periods_one_start', sql`${table.startSeason} is null or ${table.startDay} is null`),
    check(
      'club_name_periods_start_season_format',
      sql`${table.startSeason} is null or ${table.startSeason} regexp '^[0-9]{4}/[0-9]{2}$'`,
    ),
    check(
      'club_name_periods_start_after_first',
      sql`${table.position} = 0 or ${table.startSeason} is not null or ${table.startDay} is not null`,
    ),
  ],
)

export type ClubNamePeriod = typeof clubNamePeriods.$inferSelect

export type NewClubNamePeriod = typeof clubNamePeriods.$inferInsert

/** Where a stored score at half-time comes from (see `matches.half_time_source`). */
export const halfTimeSources = ['redactie', 'oude-fansite', 'doelpunten'] as const

export type HalfTimeSource = (typeof halfTimeSources)[number]

/**
 * The matches of sc Heerenveen 1 (men), from the Dutch Wikipedia: the Eredivisie, the KNVB
 * Beker and the play-offs for the Conference League or the Europa League. A season starts on
 * 1 July and is written `2026/27`. The importer reads the current season only and never changes
 * or removes the rows of an earlier one.
 *
 * `round` is the label as Wikipedia has it, such as `Speelronde 12` or `Eerste ronde`; it is
 * unique per season and competition, because sc Heerenveen plays one match in each. `home` is
 * true for a match at the Abe Lenstra Stadion. `goals_for` and `goals_against` are the goals
 * of sc Heerenveen and of the opponent, and both are empty unless the match is `played`.
 *
 * `extra_time` is true when a played match of the cup or the play-offs went to extra time.
 * When the score was still level after that, a shoot-out decides it, and `penalties_for` and
 * `penalties_against` hold its score from the side of sc Heerenveen and of the opponent: both
 * or neither. Only the cup and the play-offs have them, and `goals_for` and `goals_against`
 * stay the score as Wikipedia gives it, shoot-out not included.
 *
 * `after_ninety_for` and `after_ninety_against` hold the score after 90 minutes of a match with
 * extra time, from the same two sides: both or neither. They are empty when the page does not
 * give that score. They can equal the final score, because extra time can pass without a goal,
 * but never exceed it.
 *
 * `note` is a line under the match, from facts the page gives, and is empty for nearly every
 * match. The importer writes it for a match that was stopped and finished later: "Gestaakt in
 * minuut 82. Het restant is op 11 mei gespeeld in het Abe Lenstra Stadion." Such a match counts
 * for where and when it began (`stadium`, `match_date`, `kickoff_at`, `home`), and the note is
 * the only place that holds where the rest was played.
 *
 * `attendance` is the number of spectators and `referee` the full name of the referee, as the
 * page gives them (no link, no photo). Both are empty when the page does not give them.
 * `attendance` is 0 for a match without an audience, never above `matchLimits.attendance`, and
 * only for a played match. For a match that was stopped and finished later they are the ones of
 * the block of the stopped match, like the other facts of where and when it began.
 *
 * `match_date` is the local day (Europe/Amsterdam), or the first day when Wikipedia only knows
 * a weekend. `kickoff_at` is the kick-off in UTC and is empty while the time is unknown: the
 * KNVB announces the times of rounds 22 to 32 on 22 December 2026. `date_text` then holds the
 * date as Wikipedia gives it, such as `12-14 februari 2027`, and is empty when the kick-off is
 * known.
 *
 * `data_source` says which import the match comes from (see `matchDataSources`), and so which
 * import may change or remove it. Only a match of the old fansite or of the editors may have
 * neither `kickoff_at` nor `date_text`: its date is then known and its time is not. A match of
 * the editors has `source_line`, where they took it from, (required).
 *
 * `result_set_at` is the moment the importer first saw the current result, so it can tell a
 * correction of a few hours old from a change after days (see `match_changes`).
 *
 * `club_id` is the opponent as a club (`clubs`), which gives it a fixed name in an address.
 * `opponent` stays as Wikipedia wrote it in this match.
 */
export const matches = mysqlTable(
  'matches',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    competition: mysqlEnum('competition', competitions).notNull(),
    round: varchar('round', { length: matchLimits.round }).notNull(),
    opponent: varchar('opponent', { length: matchLimits.opponent }).notNull(),
    clubId: int('club_id', { unsigned: true })
      .notNull()
      .references(() => clubs.id),
    home: boolean('home').notNull(),
    // Played on a ground of neither club (#1855). `home` stays the order of the clubs in the
    // source, for the score and the predictions; the figures count a neutral match as neither
    // home nor away. The importer sets it with `isNeutralMatch`, the editors with the facts.
    neutral: boolean('neutral').notNull().default(false),
    stadium: varchar('stadium', { length: matchLimits.stadium }),
    // The stadium as a thing of its own (#1297), empty while no stadium is certain. `stadium`
    // stays the text of the source.
    stadiumId: int('stadium_id', { unsigned: true }).references(() => stadiums.id, { onDelete: 'set null' }),
    status: mysqlEnum('status', matchStatuses).notNull(),
    goalsFor: int('goals_for', { unsigned: true }),
    goalsAgainst: int('goals_against', { unsigned: true }),
    extraTime: boolean('extra_time').notNull().default(false),
    penaltiesFor: int('penalties_for', { unsigned: true }),
    penaltiesAgainst: int('penalties_against', { unsigned: true }),
    afterNinetyFor: int('after_ninety_for', { unsigned: true }),
    afterNinetyAgainst: int('after_ninety_against', { unsigned: true }),
    // The score at half-time of the regular playing time (#1445), empty while it isn't known.
    halfTimeFor: int('half_time_for', { unsigned: true }),
    halfTimeAgainst: int('half_time_against', { unsigned: true }),
    // Who gave it: the editors, the old fansite, or the goals (`doelpunten`, worked out by
    // `updateHalfTimeFromGoals`, which refreshes only its own values).
    halfTimeSource: mysqlEnum('half_time_source', halfTimeSources),
    matchDate: date('match_date', { mode: 'string' }).notNull(),
    kickoffAt: datetime('kickoff_at'),
    dateText: varchar('date_text', { length: matchLimits.dateText }),
    note: varchar('note', { length: matchLimits.note }),
    attendance: int('attendance', { unsigned: true }),
    referee: varchar('referee', { length: matchLimits.referee }),
    // The referee as a thing of its own (#2240), found from `referee`, which stays the text of
    // the source (see `linkMatchToReferee`).
    refereeId: int('referee_id', { unsigned: true }).references(() => referees.id, { onDelete: 'set null' }),
    resultSetAt: datetime('result_set_at'),
    dataSource: mysqlEnum('data_source', matchDataSources).notNull().default('wikipedia'),
    sourceLine: varchar('source_line', { length: matchLimits.sourceLine }),
    // Where a match that the centenary book took over came from before: Wikipedia, the
    // archive, the editors, or more than one (see `matchBookOriginals`). Empty for a match the
    // book added and for every match the book did not touch.
    previousSources: previousSourceSet('previous_sources'),
    // The link to the thread of the match on the forum (#2187), empty while an editor has not
    // set one. Only an editor sets it: the import never touches it.
    forumThread: varchar('forum_thread', { length: matchLimits.forumThread }),
  },
  (table) => [
    unique('matches_season_competition_round_unique').on(table.season, table.competition, table.round),
    index('matches_season_match_date_idx').on(table.season, table.matchDate),
    check(
      'matches_result_only_when_played',
      sql`(${table.status} = 'played' and ${table.goalsFor} is not null and ${table.goalsAgainst} is not null) or (${table.status} <> 'played' and ${table.goalsFor} is null and ${table.goalsAgainst} is null)`,
    ),
    check(
      'matches_time_or_text',
      sql`${table.dataSource} <> 'wikipedia' or ${table.kickoffAt} is not null or ${table.dateText} is not null`,
    ),
    check(
      'matches_extra_time_only_in_played_knockout',
      sql`${table.extraTime} = 0 or (${table.status} = 'played' and ${table.competition} not in ('Eredivisie', 'Eerste divisie'))`,
    ),
    check(
      'matches_penalties_in_a_pair',
      sql`(${table.penaltiesFor} is null and ${table.penaltiesAgainst} is null) or (${table.penaltiesFor} is not null and ${table.penaltiesAgainst} is not null)`,
    ),
    check(
      'matches_penalties_after_level_extra_time',
      sql`${table.penaltiesFor} is null or (${table.extraTime} = 1 and ${table.goalsFor} = ${table.goalsAgainst})`,
    ),
    check(
      'matches_after_ninety_in_a_pair',
      sql`(${table.afterNinetyFor} is null and ${table.afterNinetyAgainst} is null) or (${table.afterNinetyFor} is not null and ${table.afterNinetyAgainst} is not null)`,
    ),
    check(
      'matches_after_ninety_within_extra_time',
      sql`${table.afterNinetyFor} is null or (${table.extraTime} = 1 and ${table.afterNinetyFor} <= ${table.goalsFor} and ${table.afterNinetyAgainst} <= ${table.goalsAgainst})`,
    ),
    check(
      'matches_half_time_in_a_pair',
      sql`(${table.halfTimeFor} is null and ${table.halfTimeAgainst} is null) or (${table.halfTimeFor} is not null and ${table.halfTimeAgainst} is not null)`,
    ),
    check(
      'matches_half_time_source_with_the_score',
      sql`(${table.halfTimeFor} is null) = (${table.halfTimeSource} is null)`,
    ),
    check(
      'matches_half_time_within_the_result',
      sql`${table.halfTimeFor} is null or (${table.status} = 'played' and ${table.halfTimeFor} <= coalesce(${table.afterNinetyFor}, ${table.goalsFor}) and ${table.halfTimeAgainst} <= coalesce(${table.afterNinetyAgainst}, ${table.goalsAgainst}))`,
    ),
    check(
      'matches_attendance_in_range_when_played',
      sql`${table.attendance} is null or (${table.status} = 'played' and ${table.attendance} <= ${sql.raw(String(matchLimits.attendance))})`,
    ),
    check(
      'matches_source_line_for_editors',
      sql`${table.dataSource} <> 'redactie' or coalesce(char_length(${table.sourceLine}), 0) > 0`,
    ),
    check('matches_referee_not_empty', sql`${table.referee} is null or char_length(${table.referee}) > 0`),
  ],
)

/** The most characters a quote of a forum member, a screen name and a post address hold. */
export const matchQuoteLimits = { screenName: 100, text: 280, url: 300 }

/** The most quotes a match has (#2187): more is a report, not a quote. */
export const matchQuotesMostPerMatch = 3

/**
 * A quote of a forum member at a match (#2187): what an editor pasted, with the screen name
 * and the address of the post on the forum. We keep nothing else of the post. A quote belongs
 * to one match and goes with it. The import never touches it. `added_by` is the account of the
 * editor, empty for the made-up quotes of the seed; the log (`quote.add`) says who added the
 * others.
 */
export const matchQuotes = mysqlTable(
  'match_quotes',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    text: varchar('text', { length: matchQuoteLimits.text }).notNull(),
    screenName: varchar('screen_name', { length: matchQuoteLimits.screenName }).notNull(),
    url: varchar('url', { length: matchQuoteLimits.url }).notNull(),
    addedBy: int('added_by', { unsigned: true }).references(() => adminUsers.id, { onDelete: 'set null' }),
    addedAt: datetime('added_at').notNull(),
  },
  (table) => [index('match_quotes_match_id_idx').on(table.matchId)],
)

export type MatchQuote = typeof matchQuotes.$inferSelect

/**
 * The written report of a match from the archive of the Fansite of 1997 to 2006 (issue 2871):
 * not to be confused with `match_records`, which holds line-ups and events. The
 * import writes the five parts from the files of the old site, as plain text with line breaks
 * and without a writer, and removes a row that the files no longer have. `hidden_at` is filled
 * when the editors have hidden the report (issue 2873): the import never touches it. A report
 * goes with its match.
 */
export const matchReports = mysqlTable(
  'match_reports',
  {
    matchId: int('match_id', { unsigned: true })
      .primaryKey()
      .references(() => matches.id, { onDelete: 'cascade' }),
    summary: text('summary'),
    firstHalf: text('first_half'),
    secondHalf: text('second_half'),
    reactions: text('reactions'),
    conclusion: text('conclusion'),
    hiddenAt: datetime('hidden_at'),
  },
  (table) => [
    check(
      'match_reports_has_text',
      sql`coalesce(${table.summary}, ${table.firstHalf}, ${table.secondHalf}, ${table.reactions}, ${table.conclusion}) is not null`,
    ),
  ],
)

export type MatchReport = typeof matchReports.$inferSelect

/**
 * A match of ours that is drawn but has no opponent yet: Wikipedia names two clubs, as in
 * `Excelsior '31 of N.E.C.` (#1980). It is not a row of `matches`, which needs a club: only the
 * card Programma shows it. The import replaces the rows of a season on every read that
 * succeeds, and there is none for a competition and round that `matches` has.
 */
export const matchAnnouncements = mysqlTable(
  'match_announcements',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    competition: mysqlEnum('competition', competitions).notNull(),
    round: varchar('round', { length: matchLimits.round }).notNull(),
    // The text of Wikipedia for the two clubs, never a club of `clubs`.
    opponent: varchar('opponent', { length: matchLimits.opponent }).notNull(),
    home: boolean('home').notNull(),
    matchDate: date('match_date', { mode: 'string' }).notNull(),
    dateText: varchar('date_text', { length: matchLimits.dateText }).notNull(),
    kickoffAt: datetime('kickoff_at'),
    // Empty for an away match: the ground depends on who wins the round before.
    stadium: varchar('stadium', { length: matchLimits.stadium }),
  },
  (table) => [
    unique('match_announcements_season_competition_round_unique').on(table.season, table.competition, table.round),
  ],
)

export type Match = typeof matches.$inferSelect

export type NewMatch = typeof matches.$inferInsert

/** The most goals a supporter can predict for one side, at half-time or full time (#1447). */
export const predictionMaxGoals = 9

/**
 * The predictions of supporters for the game Foarsizzing (issue 1447): the half-time and the
 * full-time score of one match, as the goals of the home and the away club. The home club is
 * the club that plays at home in the match, so the columns follow the order on the line, not
 * sc Heerenveen. The full-time score is the score after 90 minutes plus stoppage time. A
 * supporter has one row per match, which they can change until the kick-off. `supporter_id`
 * is emptied when the account is closed (`ON DELETE SET NULL`), so what was predicted stays
 * without a link to a person (see `gamePlaces` in the site). Times are UTC.
 */
export const predictions = mysqlTable(
  'predictions',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    supporterId: int('supporter_id', { unsigned: true }).references(() => supporters.id, { onDelete: 'set null' }),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    halftimeHome: smallint('halftime_home', { unsigned: true }).notNull(),
    halftimeAway: smallint('halftime_away', { unsigned: true }).notNull(),
    fullTimeHome: smallint('full_time_home', { unsigned: true }).notNull(),
    fullTimeAway: smallint('full_time_away', { unsigned: true }).notNull(),
    createdAt: datetime('created_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    updatedAt: datetime('updated_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
  },
  (table) => [
    unique('predictions_supporter_id_match_id_unique').on(table.supporterId, table.matchId),
    index('predictions_match_id_idx').on(table.matchId),
    check(
      'predictions_goals_in_range',
      sql`${table.halftimeHome} <= ${sql.raw(String(predictionMaxGoals))} and ${table.halftimeAway} <= ${sql.raw(String(predictionMaxGoals))} and ${table.fullTimeHome} <= ${sql.raw(String(predictionMaxGoals))} and ${table.fullTimeAway} <= ${sql.raw(String(predictionMaxGoals))}`,
    ),
  ],
)

export type Prediction = typeof predictions.$inferSelect

/**
 * The four players a supporter chose for a match in the game Fjouwer (issue 1469): one row per
 * supporter and match, with the four players in `player_1_id` to `player_4_id`, in the order
 * the supporter ticked them in the form (the order of the squad). The supporter can change the
 * row until the kick-off, and `updated_at` is the moment of the last save. A supporter without
 * a row for a match has the four of their previous match in that season: that is worked out in
 * the query and writes no row. A player is a row of the season (`players`), so a new season
 * starts with no four. `supporter_id` is emptied when the account is closed, as in
 * `predictions`. Times are UTC.
 */
export const fantasyPicks = mysqlTable(
  'fantasy_picks',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    supporterId: int('supporter_id', { unsigned: true }).references(() => supporters.id, { onDelete: 'set null' }),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    player1Id: int('player_1_id', { unsigned: true })
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    player2Id: int('player_2_id', { unsigned: true })
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    player3Id: int('player_3_id', { unsigned: true })
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    player4Id: int('player_4_id', { unsigned: true })
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    createdAt: datetime('created_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    updatedAt: datetime('updated_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
  },
  (table) => [
    unique('fantasy_picks_supporter_id_match_id_unique').on(table.supporterId, table.matchId),
    index('fantasy_picks_match_id_idx').on(table.matchId),
  ],
)

export type FantasyPick = typeof fantasyPicks.$inferSelect

/**
 * The line a player has in the game Fjouwer (issue 1469): goalkeeper, defender, midfielder or
 * attacker, kept at the first use of the player in his season and never changed after that, so
 * a change of his position halfway the season does not rewrite the points. A player is a row of
 * one season, so the line is fixed per season. It is made from the position of the player
 * (`players.position`, else the line of the person) at that moment. Times are UTC.
 */
export const fantasyPlayerLines = mysqlTable('fantasy_player_lines', {
  playerId: int('player_id', { unsigned: true })
    .primaryKey()
    .references(() => players.id, { onDelete: 'cascade' }),
  line: mysqlEnum('line', playerPositions).notNull(),
  createdAt: datetime('created_at')
    .notNull()
    .default(sql`(UTC_TIMESTAMP())`),
})

/**
 * The reminders by e-mail that were sent for the game Foarsizzing (issue 1461): one row for
 * each supporter and match, so a second run or a restart sends nothing twice, also when the
 * kick-off moves. The row is made just before the mail goes out and removed again when the mail
 * fails, so a mail that did not go out does not count as sent. It goes with the supporter and
 * with the match, and the step removes the rows of matches older than 30 days. It holds no
 * address and no name. Times are UTC.
 */
export const supporterReminders = mysqlTable(
  'supporter_reminders',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    supporterId: int('supporter_id', { unsigned: true })
      .notNull()
      .references(() => supporters.id, { onDelete: 'cascade' }),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    sentAt: datetime('sent_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
  },
  (table) => [
    unique('supporter_reminders_supporter_id_match_id_unique').on(table.supporterId, table.matchId),
    index('supporter_reminders_match_id_idx').on(table.matchId),
  ],
)

/** The most characters of a story of a fan (#2230). */
export const storyMaxLength = 320

/** How a story of a fan stands: with the editors, on the site, or not placed. */
export const storyStatuses = ['waiting', 'approved', 'rejected'] as const

export type StoryStatus = (typeof storyStatuses)[number]

/**
 * The stories of fans at a match or a player (Fan ’e tribune, #2230, #2233): at most one for
 * each supporter and match, and one for each supporter and person, plain text of one paragraph.
 * A story is about exactly one of the two. Only the supporter writes the text; the editors
 * approve or refuse it (#2231), and a change makes it wait again. `submitted_at` is when the
 * supporter last sent or changed it. It goes with the account and with the match or the person;
 * a merge of two persons moves it first (`mergePersonInto`). Times are UTC.
 */
export const supporterStories = mysqlTable(
  'supporter_stories',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    supporterId: int('supporter_id', { unsigned: true })
      .notNull()
      .references(() => supporters.id, { onDelete: 'cascade' }),
    matchId: int('match_id', { unsigned: true }).references(() => matches.id, { onDelete: 'cascade' }),
    personId: int('person_id', { unsigned: true }).references(() => persons.id, { onDelete: 'cascade' }),
    text: varchar('text', { length: storyMaxLength }).notNull(),
    status: mysqlEnum('status', storyStatuses).notNull().default('waiting'),
    submittedAt: datetime('submitted_at').notNull(),
  },
  (table) => [
    unique('supporter_stories_supporter_id_match_id_unique').on(table.supporterId, table.matchId),
    index('supporter_stories_match_id_status_idx').on(table.matchId, table.status),
    unique('supporter_stories_supporter_id_person_id_unique').on(table.supporterId, table.personId),
    index('supporter_stories_person_id_status_idx').on(table.personId, table.status),
    check('supporter_stories_match_or_person', sql`(${table.matchId} IS NULL) <> (${table.personId} IS NULL)`),
  ],
)

/** Where the numbers of a row in `match_statistics` come from. */
export const matchStatisticsSources = ['Oude fansite', 'TheStatsAPI'] as const

/**
 * The statistics of a played match: one row for each match, from one source. The old fansite
 * (`Oude fansite`) filled the corners, offsides and fouls, and only when at least one of the
 * six numbers was above 0, because 0-0-0 meant "not known" there. The files of TheStatsAPI
 * (`TheStatsAPI`, #2344) also give possession, shots, shots on target, big chances and the
 * expected goals (xG). All numbers are from the side of sc Heerenveen, like `goals_for` and
 * `goals_against`. A number that is empty is not known: it is never 0. The row goes with its
 * match. The card Cijfers of the page of a match reads it (#2345).
 */
export const matchStatistics = mysqlTable(
  'match_statistics',
  {
    matchId: int('match_id', { unsigned: true })
      .primaryKey()
      .references(() => matches.id, { onDelete: 'cascade' }),
    source: varchar('source', { length: 20 }).$type<(typeof matchStatisticsSources)[number]>().notNull(),
    cornersFor: int('corners_for', { unsigned: true }),
    cornersAgainst: int('corners_against', { unsigned: true }),
    offsidesFor: int('offsides_for', { unsigned: true }),
    offsidesAgainst: int('offsides_against', { unsigned: true }),
    foulsFor: int('fouls_for', { unsigned: true }),
    foulsAgainst: int('fouls_against', { unsigned: true }),
    /** Ball possession in whole per cent, 0 to 100. */
    possessionFor: int('possession_for', { unsigned: true }),
    possessionAgainst: int('possession_against', { unsigned: true }),
    shotsFor: int('shots_for', { unsigned: true }),
    shotsAgainst: int('shots_against', { unsigned: true }),
    shotsOnTargetFor: int('shots_on_target_for', { unsigned: true }),
    shotsOnTargetAgainst: int('shots_on_target_against', { unsigned: true }),
    bigChancesFor: int('big_chances_for', { unsigned: true }),
    bigChancesAgainst: int('big_chances_against', { unsigned: true }),
    /** Expected goals, with two decimals as the files give them. */
    expectedGoalsFor: decimal('expected_goals_for', { precision: 5, scale: 2 }),
    expectedGoalsAgainst: decimal('expected_goals_against', { precision: 5, scale: 2 }),
  },
  (table) => [check('match_statistics_source_known', sql`${table.source} in ('Oude fansite', 'TheStatsAPI')`)],
)

export type MatchStatistics = typeof matchStatistics.$inferSelect

export type NewMatchStatistics = typeof matchStatistics.$inferInsert

/** The most characters the player column of `match_goals` holds. */
export const matchGoalPlayerMaxLength = 100

/** The longest reason of a missed penalty we keep, as the page writes it (`naast`). */
export const matchPenaltyMissReasonMaxLength = 100

/**
 * The goals of a played match, one row for each, from the Dutch Wikipedia. `ours` is true for a
 * goal of sc Heerenveen and false for a goal of the opponent; an own goal belongs to the club
 * that benefits from it, so the goals of a club add up to its goals in `matches`. `minute` is
 * the minute on the clock, and `stoppage_minutes` the minutes of added time after it: 45 and 1
 * for "45+1". Added time is empty for a goal in regular time, and for a goal without a minute:
 * the old fansite did not know the minute of 4 goals, and the minute is empty then. `player` is
 * the name as the page shows it, such as `Van Bergen`. A row belongs to its match and goes with
 * it.
 *
 * `player_id` is the player of ours who scored, in `players`, and `wikipedia_page` the page the
 * goal links to (`Luca Oyen` for `[[Luca Oyen|Oyen]]`), empty when the name has no link. Only
 * the goals of a player of ours have a `player_id`: a goal of sc Heerenveen that is not an own
 * goal, and an own goal of one of our players, which is listed under the opponent. The goal of
 * a player of another club, and an own goal of an opponent, have none, and neither has a goal
 * we could not link. The importer lays the links (see `link-players.ts`); a player that is
 * deleted leaves his goals behind without a link.
 *
 * `person_id` is the person (`persons`) of the page the goal links to, for a goal of ours and
 * of an opponent alike. It is empty for a goal without a page, and until the importer has asked
 * Wikipedia about the title. `wikipedia_page` stays the title as the match page writes it.
 *
 * `appearance_id` is the player who scored and `assist_appearance_id` the player who gave the
 * assist, in the record of the match (`match_appearances`). Both are empty for a goal without
 * a record, and a deleted appearance leaves the goal itself behind. `no_assist` is true when
 * an editor chose "Geen assist" (#2300): where it is false, an empty assist means that we
 * don't know it. The imports never set it and never give such a goal an assist. A record is
 * stored with the goals of the match (see `match_records`), and then `match_edits` marks the
 * goals as the editors', so the import leaves them alone.
 *
 * The importer stores the rows in the order they are shown, so the order of `id` breaks a tie
 * between two goals in the same minute. A match has none of them when the page did not name
 * the scorers yet, or when they did not fit the result.
 */
export const matchGoals = mysqlTable(
  'match_goals',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    ours: boolean('ours').notNull(),
    minute: int('minute', { unsigned: true }),
    stoppageMinutes: int('stoppage_minutes', { unsigned: true }),
    sourceName: varchar('player', { length: matchGoalPlayerMaxLength }).notNull(),
    playerId: int('player_id', { unsigned: true }).references(() => players.id, { onDelete: 'set null' }),
    personId: int('person_id', { unsigned: true }).references(() => persons.id, { onDelete: 'set null' }),
    wikipediaPage: varchar('wikipedia_page', { length: wikipediaPageMaxLength }),
    ownGoal: boolean('own_goal').notNull().default(false),
    penalty: boolean('penalty').notNull().default(false),
    appearanceId: int('appearance_id', { unsigned: true }).references((): AnyMySqlColumn => matchAppearances.id, {
      onDelete: 'set null',
    }),
    assistAppearanceId: int('assist_appearance_id', { unsigned: true }).references(
      (): AnyMySqlColumn => matchAppearances.id,
      { onDelete: 'set null' },
    ),
    noAssist: boolean('no_assist').notNull().default(false),
  },
  (table) => [
    index('match_goals_match_id_idx').on(table.matchId),
    index('match_goals_player_id_idx').on(table.playerId),
    index('match_goals_appearance_id_idx').on(table.appearanceId),
    index('match_goals_assist_appearance_id_idx').on(table.assistAppearanceId),
    check('match_goals_not_own_goal_and_penalty', sql`${table.ownGoal} = 0 or ${table.penalty} = 0`),
    check('match_goals_stoppage_needs_minute', sql`${table.stoppageMinutes} is null or ${table.minute} is not null`),
  ],
)

export type MatchGoal = typeof matchGoals.$inferSelect

export type NewMatchGoal = typeof matchGoals.$inferInsert

/**
 * A penalty that Wikipedia says was missed, of a match that has no record (#408): the side of
 * the taker, the name as Wikipedia writes it, the page and the person when we know them, the
 * minute when the page has one, and the reason as the page writes it (`gepakt`, `naast`). The
 * import replaces the rows of a match at every read, as it does the goals. A match with a
 * record has its missed penalties in `match_incidents` and no row here, so the card
 * Strafschoppen counts one penalty once; only those of an opponent without players in the
 * record are a row here (#2209). A penalty of a shoot-out is no row.
 */
export const matchPenaltyMisses = mysqlTable(
  'match_penalty_misses',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    ours: boolean('ours').notNull(),
    name: varchar('name', { length: matchGoalPlayerMaxLength }).notNull(),
    wikipediaPage: varchar('wikipedia_page', { length: wikipediaPageMaxLength }),
    personId: int('person_id', { unsigned: true }).references(() => persons.id, { onDelete: 'set null' }),
    minute: int('minute', { unsigned: true }),
    stoppageMinutes: int('stoppage_minutes', { unsigned: true }),
    reason: varchar('reason', { length: matchPenaltyMissReasonMaxLength }),
    createdAt: datetime('created_at').notNull(),
  },
  (table) => [
    index('match_penalty_misses_match_id_idx').on(table.matchId),
    index('match_penalty_misses_person_id_idx').on(table.personId),
    check(
      'match_penalty_misses_stoppage_needs_minute',
      sql`${table.stoppageMinutes} is null or ${table.minute} is not null`,
    ),
  ],
)

export type MatchPenaltyMiss = typeof matchPenaltyMisses.$inferSelect

export type NewMatchPenaltyMiss = typeof matchPenaltyMisses.$inferInsert

/** The longest name a card of a season page is kept under, as a source writes it. */
export const matchUnrecordedCardNameMaxLength = 100

/**
 * How many assists a player of ours gave in a match, as the files of TheStatsAPI count them
 * (#2840): the files don't say at which goal. The importer writes the rows
 * (`import:match-assists`). They hang on the match and the player and not on the record, so
 * they stay when an editor saves it. `readExtraAssists` says how many count beside the assists
 * at the goals. A row goes with its match and with its player.
 */
export const matchSourceAssists = mysqlTable(
  'match_source_assists',
  {
    matchId: int('match_id', { unsigned: true }).notNull(),
    playerId: int('player_id', { unsigned: true }).notNull(),
    assists: int('assists', { unsigned: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.matchId, table.playerId], name: 'match_source_assists_pk' }),
    foreignKey({
      columns: [table.matchId],
      foreignColumns: [matches.id],
      name: 'match_source_assists_match_fk',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.playerId],
      foreignColumns: [players.id],
      name: 'match_source_assists_player_fk',
    }).onDelete('cascade'),
    index('match_source_assists_player_id_idx').on(table.playerId),
    check('match_source_assists_given', sql`${table.assists} > 0`),
  ],
)

/**
 * A card of a match that has no record with a line-up, from the page of the season on the
 * Dutch Wikipedia (#2729): the side, the name as the page writes it, the person when the name
 * fits one player of the squad of that season, the kind, and the minute and added time when the
 * page has them. Both may be empty, also for a red card, since these cards decide no minutes of
 * play. A second yellow card is a `geel` and a `geel-rood`. The import keeps the rows of a
 * match to what the page says; a match with a record has its cards in `match_cards`, and the
 * site shows those only.
 */
export const matchUnrecordedCards = mysqlTable(
  'match_unrecorded_cards',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true }).notNull(),
    ours: boolean('ours').notNull(),
    name: varchar('name', { length: matchUnrecordedCardNameMaxLength }).notNull(),
    personId: int('person_id', { unsigned: true }),
    kind: mysqlEnum('kind', ['geel', 'geel-rood', 'rood']).notNull(),
    minute: int('minute', { unsigned: true }),
    stoppageMinutes: int('stoppage_minutes', { unsigned: true }),
    createdAt: datetime('created_at').notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.matchId],
      foreignColumns: [matches.id],
      name: 'match_unrecorded_cards_match_fk',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.personId],
      foreignColumns: [persons.id],
      name: 'match_unrecorded_cards_person_fk',
    }).onDelete('set null'),
    index('match_unrecorded_cards_match_id_idx').on(table.matchId),
    index('match_unrecorded_cards_person_id_idx').on(table.personId),
    check(
      'match_unrecorded_cards_stoppage_needs_minute',
      sql`${table.stoppageMinutes} is null or ${table.minute} is not null`,
    ),
  ],
)

export type MatchUnrecordedCard = typeof matchUnrecordedCards.$inferSelect

export type NewMatchUnrecordedCard = typeof matchUnrecordedCards.$inferInsert

/**
 * What the editors filled in or corrected of a match, one row per match that has an entry. The
 * entry itself is in `matches` and `match_goals`, where every page reads it; this row marks
 * which parts of the match are theirs: `kickoff_edited` for the kick-off (`match_date`,
 * `kickoff_at`, `date_text`), `result_edited` for the status and the result (the score, extra
 * time, the score after 90 minutes and the penalties), `goals_edited` for the goals and
 * `facts_edited` for the spectators, the referee, the stadium and the note. The importer keeps
 * a marked part as it is until Wikipedia has the same, and then clears the marker; the row is
 * gone when no marker is left.
 *
 * `edited_by`, `edited_at` and `reason` are who made the last entry, when (UTC) and why, if
 * the editor said. `audit_log` has every entry. `before_match` and `before_goals` are the
 * match and its goals as JSON, as they were before the first entry (see `match-edits.ts`),
 * so removing the entry can put them back. `reported_kickoff`, `reported_result`,
 * `reported_goals` and `reported_facts` are what Wikipedia said the last time it differed
 * from the entry of that part, so the importer reports a difference once and not on every
 * run.
 */
export const matchEdits = mysqlTable(
  'match_edits',
  {
    matchId: int('match_id', { unsigned: true })
      .primaryKey()
      .references(() => matches.id, { onDelete: 'cascade' }),
    kickoffEdited: boolean('kickoff_edited').notNull().default(false),
    resultEdited: boolean('result_edited').notNull().default(false),
    goalsEdited: boolean('goals_edited').notNull().default(false),
    factsEdited: boolean('facts_edited').notNull().default(false),
    editedBy: int('edited_by', { unsigned: true })
      .notNull()
      .references(() => adminUsers.id),
    editedAt: datetime('edited_at').notNull(),
    reason: varchar('reason', { length: hiddenReasonMaxLength }),
    beforeMatch: text('before_match').notNull(),
    beforeGoals: text('before_goals').notNull(),
    reportedKickoff: text('reported_kickoff'),
    reportedResult: text('reported_result'),
    reportedGoals: text('reported_goals'),
    reportedFacts: text('reported_facts'),
  },
  (table) => [
    check(
      'match_edits_a_part_is_edited',
      sql`${table.kickoffEdited} = 1 or ${table.resultEdited} = 1 or ${table.goalsEdited} = 1 or ${table.factsEdited} = 1`,
    ),
  ],
)

export type MatchEdit = typeof matchEdits.$inferSelect

export type NewMatchEdit = typeof matchEdits.$inferInsert

/**
 * Each match of the centenary book as it was before the book, one row per match, so that the
 * book can be taken out again and the list of what it replaced can be made. `original` is the
 * match, its record with both teams and every event, its goals and the entry of the editors,
 * as JSON (see the importer's `centenary-book-originals.ts`); a match the book added has none.
 * The step `jubileumboek` writes a row just before it changes a match for the first time, and
 * never writes over that match. In `bookPlayers` the JSON also has the rows of `players` and
 * the persons the step added with this match; without any, `original` is empty for an added
 * match. The table is private: no page and no public log reads it. A row goes with its match.
 */
export const matchBookOriginals = mysqlTable('match_book_originals', {
  matchId: int('match_id', { unsigned: true })
    .primaryKey()
    .references(() => matches.id, { onDelete: 'cascade' }),
  original: mediumtext('original'),
  savedAt: datetime('saved_at')
    .notNull()
    .default(sql`(UTC_TIMESTAMP())`),
})

export type MatchBookOriginal = typeof matchBookOriginals.$inferSelect

/** The most characters the club column of `standings` holds. */
export const standingsClubMaxLength = 100

/**
 * The leagues a table of `standings` can be of. sc Heerenveen played in the Eerste divisie in
 * 1991/92 and 1992/93, so the table of those seasons is the table of that league.
 */
export const standingsCompetitions = ['Eredivisie', 'Eerste divisie'] as const

export type StandingsCompetition = (typeof standingsCompetitions)[number]

/**
 * The league table of the Eredivisie, one row per club, from the Dutch Wikipedia. `valid_on` is
 * the day the table holds for: the day of the last match that has been played. Every row of a
 * season has the same day, because the importer replaces the whole table at once. A table of
 * an earlier season stays as it was.
 *
 * `played` and `goal_difference` are worked out from the rest when the importer reads the table
 * (Wikipedia gives wins, draws, losses and goals); `goal_difference` can be negative. `points`
 * is the number on the page, so after a deduction: `points_deducted` holds the points the club
 * lost (0 for most), and `points` is 3 × won + drawn − `points_deducted`.
 */
export const standings = mysqlTable(
  'standings',
  {
    season: varchar('season', { length: matchLimits.season }).notNull(),
    /** The league the table is of. A season has one table, because we play in one league. */
    competition: mysqlEnum('competition', standingsCompetitions).notNull().default('Eredivisie'),
    position: int('position', { unsigned: true }).notNull(),
    club: varchar('club', { length: standingsClubMaxLength }).notNull(),
    played: int('played', { unsigned: true }).notNull(),
    won: int('won', { unsigned: true }).notNull(),
    drawn: int('drawn', { unsigned: true }).notNull(),
    lost: int('lost', { unsigned: true }).notNull(),
    goalsFor: int('goals_for', { unsigned: true }).notNull(),
    goalsAgainst: int('goals_against', { unsigned: true }).notNull(),
    goalDifference: int('goal_difference').notNull(),
    points: int('points', { unsigned: true }).notNull(),
    pointsDeducted: int('points_deducted', { unsigned: true }).notNull().default(0),
    validOn: date('valid_on', { mode: 'string' }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.season, table.position], name: 'standings_season_position' }),
    unique('standings_season_club_unique').on(table.season, table.club),
  ],
)

export type NewStandingsRow = typeof standings.$inferInsert

export type StandingsRow = typeof standings.$inferSelect

/**
 * The table of one group of a European tournament (#1405), from the page of the Dutch
 * Wikipedia that has the group stage: one row per club, for the group sc Heerenveen played in.
 * Our own matches are in `matches`, but the other clubs and their results are not, so the table
 * is read and not worked out. It is apart from `standings`, which is our own league.
 *
 * `competition` is the name `matches.competition` has (`UEFA Cup`), and `group_name` the
 * heading of the group (`Groep D`). `club_id` is the club, and null for sc Heerenveen itself,
 * which is no club of `clubs`. `source_page`, `language` and `read_at` (UTC) say where and when
 * the table was read, for the credit; the licence is that of the Wikipedia of the language
 * (CC BY-SA 4.0).
 *
 * The numbers are those of the page, checked when they were read: `played` is won + drawn +
 * lost, `goal_difference` is goals for − against (it can be negative) and `points` is 3 × won
 * + drawn.
 */
export const groupStandings = mysqlTable(
  'group_standings',
  {
    season: varchar('season', { length: matchLimits.season }).notNull(),
    competition: mysqlEnum('competition', competitions).notNull(),
    groupName: varchar('group_name', { length: 40 }).notNull(),
    position: int('position', { unsigned: true }).notNull(),
    clubId: int('club_id', { unsigned: true }).references(() => clubs.id, { onDelete: 'cascade' }),
    played: int('played', { unsigned: true }).notNull(),
    won: int('won', { unsigned: true }).notNull(),
    drawn: int('drawn', { unsigned: true }).notNull(),
    lost: int('lost', { unsigned: true }).notNull(),
    goalsFor: int('goals_for', { unsigned: true }).notNull(),
    goalsAgainst: int('goals_against', { unsigned: true }).notNull(),
    goalDifference: int('goal_difference').notNull(),
    points: int('points', { unsigned: true }).notNull(),
    sourcePage: varchar('source_page', { length: 255 }).notNull(),
    language: char('language', { length: 2 }).notNull(),
    readAt: datetime('read_at', { mode: 'date' }).notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.season, table.competition, table.groupName, table.position],
      name: 'group_standings_pk',
    }),
    unique('group_standings_club_unique').on(table.season, table.competition, table.groupName, table.clubId),
  ],
)

export type GroupStandingsRow = typeof groupStandings.$inferSelect

export type NewGroupStandingsRow = typeof groupStandings.$inferInsert

/**
 * The results of the Eredivisie, one row per played league match of any club, from the
 * programme page of the Dutch Wikipedia. The importer replaces the rows of a season at once,
 * like the table. A match without a result (planned or postponed) has no row until it is
 * played. The play-offs and the cup are not in it, and neither are the scorers: `matches` has
 * those for sc Heerenveen.
 *
 * `home_club` and `away_club` are written as `standings.club` writes the club, so the two can
 * be joined on the name. They are not `clubs`: the table holds no entry of the editors
 * (`match_edits`), and a club of another league has no place in it. `round` is the number of
 * the round the match is listed under, so a match that was postponed keeps its round, and
 * `played_on` is the day of the match, or the first day when only a weekend is known.
 */
export const leagueResults = mysqlTable(
  'league_results',
  {
    season: varchar('season', { length: matchLimits.season }).notNull(),
    homeClub: varchar('home_club', { length: standingsClubMaxLength }).notNull(),
    awayClub: varchar('away_club', { length: standingsClubMaxLength }).notNull(),
    round: int('round', { unsigned: true }).notNull(),
    playedOn: date('played_on', { mode: 'string' }).notNull(),
    homeGoals: int('home_goals', { unsigned: true }).notNull(),
    awayGoals: int('away_goals', { unsigned: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.season, table.homeClub, table.awayClub], name: 'league_results_season_home_away' }),
  ],
)

export type LeagueResult = typeof leagueResults.$inferSelect

export type NewLeagueResult = typeof leagueResults.$inferInsert

/**
 * The pages that hold the matches and the table: what `/wedstrijden` credits. `europa-league`
 * is the page of the English Wikipedia with the Europa League matches of 2012/13. `matches` is
 * a page with the matches of 1992/93 or 2007/08 to 2009/10 in `football box` blocks, of any
 * competition and in any language (see `language` in `wikipedia_pages`).
 */
export const matchPageKinds = ['standings', 'programme', 'cup', 'playoffs', 'europa-league', 'matches'] as const

export type MatchPageKind = (typeof matchPageKinds)[number]

export const wikipediaPageKinds = [...matchPageKinds, 'squad'] as const

/**
 * The seasons whose programme page of the Eredivisie gives the results of every club and none
 * of our matches: those come from other pages with their goals. The importer reads the pages,
 * and the admin does not name them as the source of our league matches (#2727).
 */
export const programmeResultsSeasons = ['2008/09', '2009/10'] as const

export type WikipediaPageKind = (typeof wikipediaPageKinds)[number]

/**
 * The Wikipedia pages the importer read the last time it succeeded, so a page can credit its
 * source: the pages of the matches and the page of the squad. `title` is the title of the
 * page, such as `KNVB Beker 2026/27 (mannen)`. `version` is the `Last-Modified` of the page as
 * Wikipedia sent it: the raw text of a page comes without a revision number, and this is the
 * time of the revision we read. `read_at` is the last time the page was read and every check
 * passed, in UTC. `language` is the language edition of Wikipedia the page is on, as in its
 * address: `nl` for `nl.wikipedia.org`, `en` for the English one. A page has a row for each
 * kind it is read as: the page of the club's season of 2008/09 holds the squad and the league
 * matches, and each import keeps its own row of it.
 */
export const wikipediaPages = mysqlTable(
  'wikipedia_pages',
  {
    title: varchar('title', { length: 200 }).notNull(),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    kind: mysqlEnum('kind', wikipediaPageKinds).notNull(),
    language: varchar('language', { length: 12 }).notNull().default('nl'),
    version: varchar('version', { length: 100 }),
    readAt: datetime('read_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.title, table.kind] })],
)

export type NewWikipediaPage = typeof wikipediaPages.$inferInsert

export type WikipediaPage = typeof wikipediaPages.$inferSelect

/**
 * The titles of the links on the page "Lijst van spelers van sc Heerenveen (mannen)" of the
 * Dutch Wikipedia, as the last read of the import left them (issue 1028). The list has no
 * seasons, so it only checks names: `playerListReport` compares it with `persons`, and
 * nothing here makes a player or changes a name. `read_at` is the time of the last read that
 * found the title. `country` is the code of two letters of the first flag on the line of the
 * title (#1052), or empty: `refreshPersonCountries` gives it to the person of that title.
 */
export const playerListTitles = mysqlTable('player_list_titles', {
  country: varchar('country', { length: 6 }),
  title: articleTitle('title').primaryKey(),
  readAt: datetime('read_at').notNull(),
})

export const matchImportOutcomes = ['imported', 'error', 'blocked-by-robots', 'wait'] as const

export type MatchImportOutcome = (typeof matchImportOutcomes)[number]

/**
 * The health of the match import, one row per season, like the health a feed has: the
 * last time it succeeded, the last outcome, the failed runs in a row, the last error and
 * the last warning (a correction that was taken over, or a change that waits in
 * `match_changes`). `retry_at` is when the import may ask Wikipedia again: an hour after each
 * try, longer when Wikipedia asks us to wait. Times are UTC.
 */
export const matchImports = mysqlTable('match_imports', {
  season: varchar('season', { length: matchLimits.season }).primaryKey(),
  lastSuccessAt: datetime('last_success_at'),
  lastOutcome: mysqlEnum('last_outcome', matchImportOutcomes).notNull(),
  failuresInARow: int('failures_in_a_row', { unsigned: true }).notNull().default(0),
  lastError: varchar('last_error', { length: reasonMaxLength }),
  lastErrorAt: datetime('last_error_at'),
  lastWarning: varchar('last_warning', { length: reasonMaxLength }),
  lastWarningAt: datetime('last_warning_at'),
  retryAt: datetime('retry_at'),
})

export type MatchImport = typeof matchImports.$inferSelect

/**
 * The parts of a match an editor fills in, and the importer judges one by one: the kick-off,
 * the result (with the status), the goals and the facts (the spectators, the referee, the
 * stadium and the note). Wikipedia often has the result long before the goals.
 */
export const matchParts = ['kickoff', 'result', 'goals', 'facts'] as const

export type MatchPart = (typeof matchParts)[number]

export const matchChangeStatuses = ['pending', 'accepted', 'rejected'] as const

export type MatchChangeStatus = (typeof matchChangeStatuses)[number]

export const matchChangeClasses = ['improvement', 'suspicious'] as const

export type MatchChangeClass = (typeof matchChangeClasses)[number]

/**
 * How a change was decided: `applied` is an improvement of a few hours old that the import took
 * over at once, `stood` a suspicious change that stayed on the page for seven days, `person` a
 * decision with `pnpm run import:changes` or in the admin, `reverted` a change that Wikipedia
 * undid, and `replaced` one that Wikipedia changed again into something else.
 */
export const matchChangeResolutions = ['applied', 'stood', 'person', 'reverted', 'replaced'] as const

export type MatchChangeResolution = (typeof matchChangeResolutions)[number]

/**
 * A change of a match that the importer saw on Wikipedia and judged by how reliable it looks
 * (`classify-change.ts` in the importer). Nothing is kept for a change that is plainly new
 * information, such as a first result or a goal added.
 *
 * An `improvement` is a correction of a few hours old: the import takes it over at once and the
 * row is `accepted`, `applied`. It is kept to see a match that flips back and forth. A
 * `suspicious` change waits: the match and its goals in `matches` stay as they are, and the row
 * is `pending` with the value Wikipedia shows now. It becomes `accepted` after seven days of
 * the same value or when a person accepts it, and `rejected` when Wikipedia puts the old value
 * back or a person rejects it.
 *
 * `old_value` and `new_value` describe the whole match and its goals in one line each, as the
 * importer compares them; `new_value` is empty when the match is gone from the page. `proposal`
 * is the new match and its goals as JSON, so a person can accept the change without Wikipedia.
 * `season`, `competition` and `round` name the match and stay when the match is deleted,
 * `match_id` then becomes empty. `first_seen_at` and `last_seen_at` are the first and the last
 * run that saw this new value, `times_seen` the number of runs. Times are UTC.
 *
 * A change with a `part` is a difference between Wikipedia and an entry of the editors
 * (`match_edits`): the entry stays, `old_value` is the entry for that part, `new_value` what
 * Wikipedia says, and `proposal` that part as Wikipedia has it (see `match-conflicts.ts`).
 * `mailed_at` is when the editors were mailed about the difference, and
 * `taken_over_mailed_at` when they were mailed that the importer took Wikipedia over; both stay
 * empty until a mail went out.
 *
 * One kind of change with the part `goals` is no difference with Wikipedia: the goals of a
 * match of the old fansite that do not add up to its score (`oldSiteGoalsReason` in `reason`).
 * `old_value` is the goals the match had, `new_value` the list of the files, and `proposal` has
 * both. Nobody is mailed about it and the importer never takes it over by itself.
 *
 * Another kind is a difference between two sources about a part of a match (issue 974,
 * `sourceDifferenceReasons` in `reason`): `old_value` is the part as the match has it, from
 * the source it comes from, `new_value` what the second source says, and `proposal` that part
 * as the second source has it. The match stays as it is, nobody is mailed, and only a person
 * decides it (see `source-differences.ts`).
 */
export const matchChanges = mysqlTable(
  'match_changes',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    competition: mysqlEnum('competition', competitions).notNull(),
    round: varchar('round', { length: matchLimits.round }).notNull(),
    matchId: int('match_id', { unsigned: true }).references(() => matches.id, { onDelete: 'set null' }),
    changed: varchar('changed', { length: 100 }).notNull(),
    part: mysqlEnum('part', matchParts),
    class: mysqlEnum('class', matchChangeClasses).notNull(),
    reason: varchar('reason', { length: reasonMaxLength }).notNull(),
    oldValue: text('old_value').notNull(),
    newValue: text('new_value'),
    proposal: text('proposal'),
    status: mysqlEnum('status', matchChangeStatuses).notNull(),
    resolution: mysqlEnum('resolution', matchChangeResolutions),
    firstSeenAt: datetime('first_seen_at').notNull(),
    lastSeenAt: datetime('last_seen_at').notNull(),
    timesSeen: int('times_seen', { unsigned: true }).notNull().default(1),
    decidedAt: datetime('decided_at'),
    mailedAt: datetime('mailed_at'),
    takenOverMailedAt: datetime('taken_over_mailed_at'),
  },
  (table) => [
    index('match_changes_season_status_idx').on(table.season, table.status),
    index('match_changes_match_idx').on(table.season, table.competition, table.round),
  ],
)

export type MatchChange = typeof matchChanges.$inferSelect

export type NewMatchChange = typeof matchChanges.$inferInsert

/** The longest `subject` of an alert: the kind of import and what it reads, as `feed:12`. */
export const importAlertSubjectMaxLength = 100

/**
 * Where an import that keeps failing stands with the mails about it (see `alerts.ts`), one row
 * per import: `matches:<season>`, `squad:<season>`, `feed:<id>` and `backup`. A row is there
 * while the import is failing. `failures_in_a_row` counts the failed runs, `failing_since` is
 * the first of them, and `mailed_at` is the last mail about it, empty until a mail went out.
 * A success removes the row. Times are UTC.
 */
export const importAlerts = mysqlTable('import_alerts', {
  subject: varchar('subject', { length: importAlertSubjectMaxLength }).primaryKey(),
  failingSince: datetime('failing_since').notNull(),
  failuresInARow: int('failures_in_a_row', { unsigned: true }).notNull().default(0),
  lastError: varchar('last_error', { length: reasonMaxLength }),
  mailedAt: datetime('mailed_at'),
})

export type ImportAlert = typeof importAlerts.$inferSelect

/** The most characters the name and the search term of a player hold. */
export const playerNameMaxLength = 100

/**
 * Where a row in `players` comes from, from the most complete source to the least: `selectie`
 * (a table with the whole squad), `statistieken` (a table of who played), `engels` (a squad or
 * transfers on the English Wikipedia), `transfers`, `doelpunten` and `wikidata`.
 * `wedstrijdgegevens` is a player that the editors added in a match record because the squad of
 * Wikipedia did not have him yet (see `match_records`). `redactie` is a player the editors
 * added to the squad of a season in the admin (issue 1020); it is the last one, so a season is
 * never called after it while another source has players. It says how complete a season is, so
 * a page can tell when a list may be missing players.
 */
export const playerSources = [
  'selectie',
  'statistieken',
  'engels',
  'transfers',
  'doelpunten',
  'wikidata',
  'wedstrijdgegevens',
  'redactie',
] as const

export type PlayerSource = (typeof playerSources)[number]

/**
 * The fields of a player the editors can set in the admin, and the importer then leaves alone
 * (issue 1022): the name, the shirt number, the line and the page on Wikipedia.
 */
export const playerFields = ['name', 'shirt_number', 'position', 'wikipedia_page'] as const

export type PlayerField = (typeof playerFields)[number]

/**
 * A `SET` of MariaDB over `playerFields`: the driver gives the names with a comma between
 * them, and an empty text for none.
 */
const playerFieldSet = customType<{ data: PlayerField[]; driverData: string }>({
  dataType: () => `set(${playerFields.map((field) => `'${field}'`).join(',')})`,
  fromDriver: (value) => playerFields.filter((field) => value.split(',').includes(field)),
  toDriver: (value) => playerFields.filter((field) => value.includes(field)).join(','),
})

/**
 * The squad of sc Heerenveen 1 (men), from the Dutch Wikipedia, one row per player and season.
 * The hourly importer reads the current season only: a good read updates the squad of the
 * season and never replaces it, so a player keeps his `id`, which the goals in `match_goals`
 * point to. The commands `import:squad` and `import:squads` read a season that is over once,
 * and add and improve rows but never remove one (`import-past-squad.ts`). A player who is no
 * longer in the table stays, with `in_squad` false and the moment he left in
 * `left_squad_at` (UTC), and comes back into the squad when the table has him again. The rows
 * of an earlier season are kept and never shown. Only what the pages need is kept: no
 * age, contract or photo, and as nationality only the country code of the flag (`country`).
 * The numbers of a player (appearances, goals and assists) are in `player_season_stats`,
 * not here.
 *
 * `name` is the name as the table shows it, such as `Joost van Aken`, and `position` the group
 * it is under. `position` is empty for a player from a list that gives none, such as a transfer
 * or a goal, and `source` says which kind of list the row comes from (see `playerSources`).
 * `shirt_number` is empty for a player without one. `previous_shirt_number` and
 * `shirt_number_from` are the number the player had before it changed in the season and the
 * day from which `shirt_number` counts: both set or both empty, set by the editors only, and
 * left alone by the importer (issue 1076). A match before that day was played with the
 * previous number. `search_term` is the name
 * without the first given name, the surname the search page looks for (`van Aken`). It is its
 * own column so one player can be corrected: the importer fills it for a new player and leaves
 * it alone for a known one. `wikipedia_page` is the page the table links to, such as `Luca
 * Oyen` or `Pim Verbeek (voetballer, 1999)`, empty when the table does not link the name. It
 * is the key that ties a goal to a player, and it is unique within a season. `country` is the
 * code of two letters (`NL`) of the flag the selection table gives the player, empty when the
 * table names none. `person_id` is the
 * person (`persons`) of that page, which is the same for the same player in every season.
 *
 * `editors_fields` lists the fields the editors set in the admin (`playerFields`, issue 1022):
 * of a player they added the name and every field they filled in, of a player they changed
 * the fields they changed. The importer never writes such a field, and keeps another value it
 * finds as a difference for the editors (`player_field_differences`). A player with the
 * source `redactie` stays in the squad when no list of Wikipedia has him.
 */
export const players = mysqlTable(
  'players',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    sourceName: varchar('name', { length: playerNameMaxLength }).notNull(),
    position: mysqlEnum('position', playerPositions),
    source: mysqlEnum('source', playerSources).notNull().default('selectie'),
    shirtNumber: int('shirt_number', { unsigned: true }),
    previousShirtNumber: int('previous_shirt_number', { unsigned: true }),
    shirtNumberFrom: date('shirt_number_from', { mode: 'string' }),
    country: varchar('country', { length: 6 }),
    searchTerm: varchar('search_term', { length: playerNameMaxLength }).notNull(),
    wikipediaPage: varchar('wikipedia_page', { length: wikipediaPageMaxLength }),
    personId: int('person_id', { unsigned: true }).references(() => persons.id, { onDelete: 'set null' }),
    inSquad: boolean('in_squad').notNull().default(true),
    leftSquadAt: datetime('left_squad_at'),
    // The editors, or their list (`import:squad-list`), took him out of the squad: no import
    // puts him back (issue 3041).
    removedByEditors: boolean('removed_by_editors').notNull().default(false),
    editorsFields: playerFieldSet('editors_fields')
      .notNull()
      .default(sql`''`),
  },
  (table) => [
    unique('players_season_name_unique').on(table.season, table.sourceName),
    unique('players_season_wikipedia_page_unique').on(table.season, table.wikipediaPage),
    check('players_left_squad_at_only_when_gone', sql`${table.inSquad} = 0 or ${table.leftSquadAt} is null`),
    check('players_shirt_number_range', sql`${table.shirtNumber} is null or ${table.shirtNumber} between 1 and 99`),
    check(
      'players_previous_shirt_number_range',
      sql`${table.previousShirtNumber} is null or ${table.previousShirtNumber} between 1 and 99`,
    ),
    check(
      'players_shirt_number_change_complete',
      sql`(${table.previousShirtNumber} is null) = (${table.shirtNumberFrom} is null)`,
    ),
  ],
)

export type NewPlayer = typeof players.$inferInsert

export type Player = typeof players.$inferSelect

/**
 * The numbers of a player in a competition of a season, from the Dutch Wikipedia: the columns
 * of the squad table (see `players`), one row per player, season and competition.
 * `appearances` counts every match the player was in, also as a substitute: it is not minutes
 * and not starts. The total over the competitions is worked out by whoever shows it, so it
 * has no row.
 *
 * The importer writes the rows in the run that reads the squad. A cell that is empty gives no
 * row, and a dash is zero. A player who leaves the squad keeps his last numbers. `updated_at`
 * (UTC) is the moment the numbers last changed, and stays when a run finds the same numbers.
 * The table is kept by volunteers, so it can run a round behind the matches; the importer
 * compares the goals with those in `match_goals` and keeps a difference for the editors (see
 * `player_stat_differences`). A row goes with its player.
 *
 * `table_goals` is empty until the editors take the goals of the matches or the records over:
 * it then keeps the goals the table of Wikipedia had, and `goals` is the number the editors
 * chose. While the table still says `table_goals` the importer leaves `goals` alone; when the
 * table says something else, `goals` follows it again and `table_goals` is emptied.
 */
export const playerSeasonStats = mysqlTable(
  'player_season_stats',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    playerId: int('player_id', { unsigned: true })
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    competition: mysqlEnum('competition', statsCompetitions).notNull(),
    appearances: int('appearances', { unsigned: true }).notNull(),
    goals: int('goals', { unsigned: true }).notNull(),
    assists: int('assists', { unsigned: true }).notNull(),
    tableGoals: int('table_goals', { unsigned: true }),
    updatedAt: datetime('updated_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
  },
  (table) => [
    unique('player_season_stats_player_season_competition_unique').on(table.playerId, table.season, table.competition),
    index('player_season_stats_season_idx').on(table.season),
  ],
)

export type NewPlayerSeasonStats = typeof playerSeasonStats.$inferInsert

export type PlayerSeasonStats = typeof playerSeasonStats.$inferSelect

/** What the goals of the squad table are compared with: the matches or the match records. */
export const playerStatSources = ['matches', 'records'] as const

export type PlayerStatSource = (typeof playerStatSources)[number]

/** How a difference in the numbers of a player was closed (see `matchChangeResolutions`). */
export const playerStatResolutions = ['person', 'reverted', 'replaced'] as const

/**
 * A difference between the goals of a player in the squad table (`player_season_stats`) and
 * the goals counted from the matches or from the match records, in a competition of a season
 * (issue 974). The importer and the admin keep it when they compare the numbers, once for the
 * same two numbers, and it waits (`pending`) until an editor decides or the difference is
 * gone. `table_goals` is what the squad table said and `other_goals` what `compared_with`
 * counted.
 *
 * An editor takes the other number over (`accepted`, `person`: `player_season_stats.goals`
 * becomes `other_goals`) or keeps the table (`rejected`, `person`). A difference a person
 * rejected does not come back while both numbers stay the same. A difference that is gone
 * closes itself as `rejected`, `reverted`, and one whose numbers changed as `rejected`,
 * `replaced`, with a new row for the new numbers. Times are UTC. A row goes with its player.
 */
export const playerStatDifferences = mysqlTable(
  'player_stat_differences',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    playerId: int('player_id', { unsigned: true })
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    competition: mysqlEnum('competition', statsCompetitions).notNull(),
    comparedWith: mysqlEnum('compared_with', playerStatSources).notNull(),
    tableGoals: int('table_goals', { unsigned: true }).notNull(),
    otherGoals: int('other_goals', { unsigned: true }).notNull(),
    status: mysqlEnum('status', matchChangeStatuses).notNull(),
    resolution: mysqlEnum('resolution', playerStatResolutions),
    firstSeenAt: datetime('first_seen_at').notNull(),
    lastSeenAt: datetime('last_seen_at').notNull(),
    decidedAt: datetime('decided_at'),
  },
  (table) => [
    index('player_stat_differences_season_status_idx').on(table.season, table.status),
    index('player_stat_differences_player_idx').on(table.playerId),
  ],
)

export type NewPlayerStatDifference = typeof playerStatDifferences.$inferInsert

export type PlayerStatDifference = typeof playerStatDifferences.$inferSelect

/**
 * A value of the import for a field of a player that the editors set (`players.editors_fields`,
 * issue 1022): the importer keeps it here instead of writing it, once for the same two values,
 * and it waits (`pending`) until an editor decides or the difference is gone. `editors_value`
 * is what the player has, empty for a field the editors left empty, and `import_value` what
 * the import read: a name, a title, a line of `playerPositions` or a shirt number as text.
 *
 * An editor takes the value of the import over (`accepted`, `person`: the player gets it and
 * the field is no longer the editors') or keeps their own (`rejected`, `person`). A difference
 * a person rejected does not come back while both values stay the same. A difference that is
 * gone closes itself as `rejected`, `reverted`, and one whose values changed as `rejected`,
 * `replaced`, with a new row for the new values. Nothing is taken over after a number of days:
 * the value of the editors stays until an editor decides. Times are UTC. A row goes with its
 * player.
 */
export const playerFieldDifferences = mysqlTable(
  'player_field_differences',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    playerId: int('player_id', { unsigned: true })
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    field: mysqlEnum('field', playerFields).notNull(),
    editorsValue: varchar('editors_value', { length: wikipediaPageMaxLength }),
    importValue: varchar('import_value', { length: wikipediaPageMaxLength }).notNull(),
    status: mysqlEnum('status', matchChangeStatuses).notNull(),
    resolution: mysqlEnum('resolution', playerStatResolutions),
    firstSeenAt: datetime('first_seen_at').notNull(),
    lastSeenAt: datetime('last_seen_at').notNull(),
    decidedAt: datetime('decided_at'),
  },
  (table) => [
    index('player_field_differences_season_status_idx').on(table.season, table.status),
    index('player_field_differences_player_idx').on(table.playerId),
  ],
)

export type NewPlayerFieldDifference = typeof playerFieldDifferences.$inferInsert

export type PlayerFieldDifference = typeof playerFieldDifferences.$inferSelect

/** Where a match record stands: `bezig` is still being filled in, `klaar` passed the rules. */
export const matchRecordStatuses = ['bezig', 'klaar'] as const

export type MatchRecordStatus = (typeof matchRecordStatuses)[number]

/**
 * The limits of a match record: the most characters of the source, the last minute of a match
 * with extra time and the most minutes of added time. The rules of a record (`@fansite/shared`)
 * use the same numbers, and the database checks them too.
 */
export const matchRecordLimits = { formation: 20, lastMinute: 120, source: 100, stoppageMinutes: 15 }

/**
 * The `source` of the record that the import of the old fansite makes (#879). The page of a
 * match reads it too: a formation of such a record that the editors did not save (`saved_by` is
 * empty) is derived from the lines of the players, and the page says so (#899).
 */
export const oldSiteRecordSource = 'Oude fansite'

/**
 * The `source` of a record that the import of the files of TheStatsAPI makes (#2174). The page
 * of a match names it under the record. These records are not under CC BY-SA 4.0.
 */
export const statsApiRecordSource = 'TheStatsAPI'

/**
 * The `source` of a record that the import of a season makes from the line-ups on the page of
 * the season on the Dutch Wikipedia (#2203). The page names that page in its credit, and says
 * under our substitutes that we don't know who stayed on the bench until the editors save it.
 */
export const wikipediaRecordSource = 'Wikipedia'

/**
 * Whether a record does not know who sat on the bench and stayed there: that of the line-ups of
 * Wikipedia (#2203), which name the substitutes who came on only, until the editors save it.
 */
export function recordBenchUnknown({ savedBy, source }: { savedBy: null | number; source: null | string }) {
  return source === wikipediaRecordSource && savedBy === null
}

/**
 * Whether our formation of a record is derived from the lines of the players of the old
 * fansite (#899) and the editors haven't saved the record: an estimate to check.
 */
export function recordFormationDerived({
  formationOurs,
  savedBy,
  source,
}: {
  formationOurs: null | string
  savedBy: null | number
  source: null | string
}) {
  return formationOurs !== null && source === oldSiteRecordSource && savedBy === null
}

/**
 * Whether the order of the players of a record says nothing about where they stood: that of the
 * files of TheStatsAPI (#2174), until the editors save the record. Such a line-up is shown
 * without a pitch and doesn't count for the places of a season.
 */
export function recordPlacesUnknown({ savedBy, source }: { savedBy: null | number; source: null | string }) {
  return source === statsApiRecordSource && savedBy === null
}

/**
 * The `source` of the record that the step `jubileumboek` of the import of the old fansite
 * makes: the name of the centenary book. Its formation is the one of the book, from the number
 * of players in each line. The page of a match shows no line "Bron: …" under it: the credit of
 * the book is a sentence of its own.
 */
export const centenaryBookRecordSource = '100 jaar vv & sc Heerenveen (2020)'

/**
 * The record of a played match: who played, who came on, the cards, the assists and the missed
 * penalties, which the Dutch Wikipedia mostly does not give. We keep it ourselves, by typing
 * over what we can check; the import of 2014/15 to 2016/17 reads our line-ups from it
 * (#2203). One row for each match, and it goes with the match. The rest of the record is
 * in `match_appearances`, `match_substitutions`, `match_cards`, `match_incidents` and
 * `match_shootout_kicks`, and the
 * goals are those of `match_goals`, which point to the players of the record. There is one row
 * for each fact, so a number on a page and the record cannot differ.
 *
 * `status` is `bezig` while a person is still filling it in, and `klaar` when it passed the
 * rules of `@fansite/shared/match-record`. The status does not decide what counts in the
 * numbers of a player: a played match with eleven starters of ours does (`countsForPlayers`).
 * `opponent_complete` says that the side of the opponent is complete too: eleven players, the
 * bench and what happened. `source` is the name of what we typed over, such as a match sheet,
 * and empty when there is none. `saved_by` and `saved_at` (UTC) are who saved the record last
 * and when; `audit_log` has every save. There is no column for the minutes a player played:
 * they follow from the substitutions and the red cards (`minutesPlayed`), so they never differ
 * from the events.
 */
export const matchRecords = mysqlTable(
  'match_records',
  {
    matchId: int('match_id', { unsigned: true })
      .primaryKey()
      .references(() => matches.id, { onDelete: 'cascade' }),
    status: mysqlEnum('status', matchRecordStatuses).notNull(),
    opponentComplete: boolean('opponent_complete').notNull().default(false),
    source: varchar('source', { length: matchRecordLimits.source }),
    formationOurs: varchar('formation_ours', { length: matchRecordLimits.formation }),
    formationOpponent: varchar('formation_opponent', { length: matchRecordLimits.formation }),
    savedBy: int('saved_by', { unsigned: true }).references(() => adminUsers.id, { onDelete: 'set null' }),
    savedAt: datetime('saved_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
  },
  (table) => [
    check('match_records_source_not_empty', sql`${table.source} is null or char_length(${table.source}) > 0`),
  ],
)

export type MatchRecord = typeof matchRecords.$inferSelect

export type NewMatchRecord = typeof matchRecords.$inferInsert

/**
 * A player in the line-up or on the bench of a match record, for both teams: one row for each.
 * `ours` is true for a player of sc Heerenveen. `player_id` is that player in `players` (of the
 * season of the match) and is empty for a player of the opponent, who has a name and, when the
 * name fits exactly one person, a `person_id` (#1544). The database cannot check that, since
 * MariaDB does not allow a check on a column that a deleted player sets to empty, so the rules
 * of a record do. `name` is always filled, so a deleted player stays in the record with his
 * name.
 * `shirt_number` is one for each team in a match, or empty for a player without one (the old
 * line-ups have none): MariaDB does not count empty values as equal in the unique key, so
 * several players of a team can be without a number. `starter` is true for the line-up and
 * false for the bench, and `captain` is true for the captain. `place` is the order of the
 * line-up of a team. A player from the bench who did not come on has this row and no other. A
 * row goes with its record, and its events with it.
 */
export const matchAppearances = mysqlTable(
  'match_appearances',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matchRecords.matchId, { onDelete: 'cascade' }),
    ours: boolean('ours').notNull(),
    playerId: int('player_id', { unsigned: true }).references(() => players.id, { onDelete: 'set null' }),
    // The person of a player of the opponent (#1544), when his name fits exactly one person
    // (see `linkOpponentPersons`). Empty for a row of ours, who has his person through
    // `player_id`, and for an opponent whose name fits nobody or more than one. MariaDB does
    // not allow a check on this column, since a deleted person sets it to empty, so
    // `linkOpponentPersons` only gives a person to a row that is not ours.
    personId: int('person_id', { unsigned: true }).references(() => persons.id, { onDelete: 'set null' }),
    sourceName: varchar('name', { length: playerNameMaxLength }).notNull(),
    shirtNumber: int('shirt_number', { unsigned: true }),
    starter: boolean('starter').notNull(),
    captain: boolean('captain').notNull().default(false),
    // The place of the player in the line-up of his team, from 1 (#1937): the starters in the
    // order of their lines, then the bench. Readers sort on it and then on `id`, so the order
    // no longer hangs on when a row was added. It has no unique key, so a writer can move
    // players one row at a time.
    place: int('place', { unsigned: true }).notNull(),
  },
  (table) => [
    unique('match_appearances_match_side_shirt_number_unique').on(table.matchId, table.ours, table.shirtNumber),
    unique('match_appearances_match_player_unique').on(table.matchId, table.playerId),
    // The events point to a player with these three columns, so an event cannot name a player
    // of another match or of the other team.
    unique('match_appearances_id_match_side_unique').on(table.id, table.matchId, table.ours),
    index('match_appearances_player_id_idx').on(table.playerId),
    index('match_appearances_person_id_idx').on(table.personId),
    check('match_appearances_name_not_empty', sql`char_length(${table.sourceName}) > 0`),
    check('match_appearances_shirt_number_range', sql`${table.shirtNumber} between 1 and 99`),
  ],
)

export type MatchAppearance = typeof matchAppearances.$inferSelect

export type NewMatchAppearance = typeof matchAppearances.$inferInsert

/**
 * When the importer last looked on Wikipedia for a player of an opponent (#1678), once for each
 * name, club and season of the rows without a person. It asks again after 180 days. A search
 * of which a request failed leaves no row. The name is that of the record, compared byte for
 * byte as Wikipedia compares titles; the rows go with their club.
 */
export const opponentNameSearches = mysqlTable(
  'opponent_name_searches',
  {
    name: articleTitle('name').notNull(),
    clubId: int('club_id', { unsigned: true })
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    searchedAt: datetime('searched_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.name, table.clubId, table.season] })],
)

/**
 * The person an editor chose for a player of an opponent (#2356): one choice per club and name,
 * for all matches. `name_key` is what `nameKey` makes of the line-up name, so capitals, accents
 * and punctuation don't count. `person_id` is empty when the editor chose nobody we know. A
 * choice goes before every rule of `linkOpponentPersons`. It goes with its club and with its
 * person; a merge of two clubs or persons moves it first.
 */
export const opponentPersonChoices = mysqlTable(
  'opponent_person_choices',
  {
    clubId: int('club_id', { unsigned: true })
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    nameKey: opponentNameKey('name_key').notNull(),
    personId: int('person_id', { unsigned: true }).references(() => persons.id, { onDelete: 'cascade' }),
    chosenBy: int('chosen_by', { unsigned: true }).references(() => adminUsers.id, { onDelete: 'set null' }),
    chosenAt: datetime('chosen_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.clubId, table.nameKey] }),
    index('opponent_person_choices_person_id_idx').on(table.personId),
  ],
)

/**
 * The person an editor chose for a scorer of an opponent who is in no line-up of theirs
 * (#2392): one choice per match and name, for the goals of the opponent with that name in that
 * match. `name_key` is what `nameKey` makes of the name of the goal. `person_id` is empty when
 * the editor chose nobody we know. A row of a line-up that such a goal points to gets the same
 * person, unless it has a choice of its own for club and name (`opponent_person_choices`). It
 * goes with its match and with its person; a merge of two persons moves it first.
 */
export const opponentScorerChoices = mysqlTable(
  'opponent_scorer_choices',
  {
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    nameKey: opponentNameKey('name_key').notNull(),
    personId: int('person_id', { unsigned: true }).references(() => persons.id, { onDelete: 'cascade' }),
    chosenBy: int('chosen_by', { unsigned: true }).references(() => adminUsers.id, { onDelete: 'set null' }),
    chosenAt: datetime('chosen_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.matchId, table.nameKey] }),
    index('opponent_scorer_choices_person_id_idx').on(table.personId),
  ],
)

/** The most characters of a spelling: as many as a name in a line-up has. */
export const personSpellingMaxLength = 100

/**
 * Other spellings of the name of a person that sources use (#2398). The import links a player
 * whose name is one of them, at every club, as it does for the name of the person. `name` is
 * the spelling as the editor typed it, and `name_key` what `nameKey` makes of it. A spelling
 * the editors take away stays with `removed_at`: it makes no new link, and a link it made
 * before still holds. The rows go with their person; a merge of two persons moves them first.
 */
export const personSpellings = mysqlTable(
  'person_spellings',
  {
    personId: int('person_id', { unsigned: true })
      .notNull()
      .references(() => persons.id, { onDelete: 'cascade' }),
    nameKey: opponentNameKey('name_key').notNull(),
    name: varchar('name', { length: personSpellingMaxLength }).notNull(),
    removedAt: datetime('removed_at'),
  },
  (table) => [primaryKey({ columns: [table.personId, table.nameKey] })],
)

/**
 * The checks that every event of a record has on its minute: from 1 to the last minute of extra
 * time, and added time (1 to 15 minutes) only after the end of a half: 45, 90, 105 or 120.
 */
function minuteChecks(table: string, minute: AnyMySqlColumn, stoppage: AnyMySqlColumn, optional = false) {
  // An empty minute passes the first check, since a check only fails on false. For the events
  // that may have none, the second check lets added time go with a minute only.
  const needsMinute = optional ? sql` and ${minute} is not null` : sql``

  return [
    check(`${table}_minute_range`, sql`${minute} between 1 and ${sql.raw(String(matchRecordLimits.lastMinute))}`),
    check(
      `${table}_stoppage_range`,
      sql`${stoppage} is null or (${stoppage} between 1 and ${sql.raw(String(matchRecordLimits.stoppageMinutes))}${needsMinute} and ${minute} in (45, 90, 105, 120))`,
    ),
  ]
}

/**
 * A substitution in a match record: the player who goes off (`appearance_out_id`), the player
 * who
 * comes on (`appearance_in_id`), the minute on the clock and the minutes of added time after it
 * (`45` and `2` for "45+2"). The minute may be unknown; then there is no added time either, and
 * the minutes of both players are unknown (`minutesPlayed`). `ours` is the team of both. A
 * player goes off once and comes on once, and both rows belong to the same match and the same
 * team.
 */
export const matchSubstitutions = mysqlTable(
  'match_substitutions',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true }).notNull(),
    ours: boolean('ours').notNull(),
    appearanceOutId: int('appearance_out_id', { unsigned: true }).notNull(),
    appearanceInId: int('appearance_in_id', { unsigned: true }).notNull(),
    minute: int('minute', { unsigned: true }),
    stoppageMinutes: int('stoppage_minutes', { unsigned: true }),
  },
  (table) => [
    foreignKey({
      columns: [table.appearanceOutId, table.matchId, table.ours],
      foreignColumns: [matchAppearances.id, matchAppearances.matchId, matchAppearances.ours],
      name: 'match_substitutions_out_appearance_fk',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.appearanceInId, table.matchId, table.ours],
      foreignColumns: [matchAppearances.id, matchAppearances.matchId, matchAppearances.ours],
      name: 'match_substitutions_in_appearance_fk',
    }).onDelete('cascade'),
    unique('match_substitutions_out_unique').on(table.appearanceOutId),
    unique('match_substitutions_in_unique').on(table.appearanceInId),
    index('match_substitutions_match_id_idx').on(table.matchId),
    check('match_substitutions_two_players', sql`${table.appearanceOutId} <> ${table.appearanceInId}`),
    ...minuteChecks('match_substitutions', table.minute, table.stoppageMinutes, true),
  ],
)

export type MatchSubstitution = typeof matchSubstitutions.$inferSelect

export type NewMatchSubstitution = typeof matchSubstitutions.$inferInsert

/** The kinds of card: yellow, yellow-red (the second yellow card of a player) and red. */
export const matchCardKinds = ['geel', 'geel-rood', 'rood'] as const

export type MatchCardKind = (typeof matchCardKinds)[number]

/**
 * A card for a player in a match record, with the minute on the clock and the minutes of added
 * time after it. `geel-rood` is the second yellow card of the player, which sends him off, and
 * is a card of its own next to his `geel`. A player has each kind once. The minute may be empty
 * (the old fansite did not know it for most yellow cards). Without the minute of a red or
 * yellow-red card, the minutes of the player sent off are unknown (`minutesPlayed`).
 */
export const matchCards = mysqlTable(
  'match_cards',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true }).notNull(),
    ours: boolean('ours').notNull(),
    appearanceId: int('appearance_id', { unsigned: true }).notNull(),
    kind: mysqlEnum('kind', matchCardKinds).notNull(),
    minute: int('minute', { unsigned: true }),
    stoppageMinutes: int('stoppage_minutes', { unsigned: true }),
  },
  (table) => [
    foreignKey({
      columns: [table.appearanceId, table.matchId, table.ours],
      foreignColumns: [matchAppearances.id, matchAppearances.matchId, matchAppearances.ours],
      name: 'match_cards_appearance_fk',
    }).onDelete('cascade'),
    unique('match_cards_appearance_kind_unique').on(table.appearanceId, table.kind),
    index('match_cards_match_id_idx').on(table.matchId),
    ...minuteChecks('match_cards', table.minute, table.stoppageMinutes, true),
  ],
)

export type MatchCard = typeof matchCards.$inferSelect

export type NewMatchCard = typeof matchCards.$inferInsert

/**
 * The kinds of incident: a penalty that was missed, and a penalty that the goalkeeper
 * stopped.
 */
export const matchIncidentKinds = ['strafschop-gemist', 'strafschop-gestopt'] as const

export type MatchIncidentKind = (typeof matchIncidentKinds)[number]

/**
 * Something that happened in a match record next to the goals, the cards and the substitutions,
 * of a player and with the minute on the clock: for now a penalty that was missed or stopped,
 * with the player who took it. It is a table with a kind, so the next kind needs no table.
 */
export const matchIncidents = mysqlTable(
  'match_incidents',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true }).notNull(),
    ours: boolean('ours').notNull(),
    appearanceId: int('appearance_id', { unsigned: true }).notNull(),
    kind: mysqlEnum('kind', matchIncidentKinds).notNull(),
    minute: int('minute', { unsigned: true }).notNull(),
    stoppageMinutes: int('stoppage_minutes', { unsigned: true }),
  },
  (table) => [
    foreignKey({
      columns: [table.appearanceId, table.matchId, table.ours],
      foreignColumns: [matchAppearances.id, matchAppearances.matchId, matchAppearances.ours],
      name: 'match_incidents_appearance_fk',
    }).onDelete('cascade'),
    index('match_incidents_match_id_idx').on(table.matchId),
    ...minuteChecks('match_incidents', table.minute, table.stoppageMinutes),
  ],
)

export type MatchIncident = typeof matchIncidents.$inferSelect

export type NewMatchIncident = typeof matchIncidents.$inferInsert

/** What came of a kick in a shoot-out: it went in, it missed, or the goalkeeper stopped it. */
export const shootoutOutcomes = ['raak', 'naast', 'gestopt'] as const

export type ShootoutOutcome = (typeof shootoutOutcomes)[number]

/** The last round of a shoot-out the database accepts. The rules of a record do not need it. */
export const shootoutLimits = { lastRound: 50 } as const

/**
 * A kick in the penalty shoot-out of a match with a record (#844): the team (`ours`), the round
 * (`1` is the first kick of each team), the player who took it and what came of it. One kick
 * for each team in each round. The player is empty for an opponent whose side of the record is
 * not complete, as with a goal; the rules of a record check that. A kick is not a goal: it
 * counts for no goals of the match or of the player, and not for the minutes. The result of the
 * series is `penalties_for` and `penalties_against` of the match, which the rules check the
 * kicks against. The order in which the teams kicked is not kept. The kicks go with the record.
 */
export const matchShootoutKicks = mysqlTable(
  'match_shootout_kicks',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matchRecords.matchId, { onDelete: 'cascade' }),
    ours: boolean('ours').notNull(),
    round: int('round', { unsigned: true }).notNull(),
    appearanceId: int('appearance_id', { unsigned: true }),
    outcome: mysqlEnum('outcome', shootoutOutcomes).notNull(),
  },
  (table) => [
    // With the match and the team, the kick cannot name a player of another match or of the
    // other team. A kick without a player has no key to check.
    foreignKey({
      columns: [table.appearanceId, table.matchId, table.ours],
      foreignColumns: [matchAppearances.id, matchAppearances.matchId, matchAppearances.ours],
      name: 'match_shootout_kicks_appearance_fk',
    }).onDelete('cascade'),
    unique('match_shootout_kicks_match_side_round_unique').on(table.matchId, table.ours, table.round),
    check(
      'match_shootout_kicks_round_range',
      sql`${table.round} between 1 and ${sql.raw(String(shootoutLimits.lastRound))}`,
    ),
  ],
)

export type MatchShootoutKick = typeof matchShootoutKicks.$inferSelect

export type NewMatchShootoutKick = typeof matchShootoutKicks.$inferInsert

/**
 * The health of the squad import, one row per season, in the same words as `match_imports`:
 * the last time it succeeded, the last outcome, the failed runs in a row, the last error and
 * the last warning, and `retry_at`, when the import may ask Wikipedia again. Times are UTC.
 */
export const squadImports = mysqlTable('squad_imports', {
  season: varchar('season', { length: matchLimits.season }).primaryKey(),
  lastSuccessAt: datetime('last_success_at'),
  lastOutcome: mysqlEnum('last_outcome', matchImportOutcomes).notNull(),
  failuresInARow: int('failures_in_a_row', { unsigned: true }).notNull().default(0),
  lastError: varchar('last_error', { length: reasonMaxLength }),
  lastErrorAt: datetime('last_error_at'),
  lastWarning: varchar('last_warning', { length: reasonMaxLength }),
  lastWarningAt: datetime('last_warning_at'),
  retryAt: datetime('retry_at'),
})

export type SquadImport = typeof squadImports.$inferSelect

/**
 * The current squad of a club we meet this season (#1541), as its article on the Dutch
 * Wikipedia lists it: one row per player. `person_id` is empty for a player without an
 * article. `shirt_number` and `position` are empty when the table has none. `read_at` is the
 * last time the article was read and the row was in it. A player who is no longer in the table
 * is removed, so the rows are the squad as it stands. Beheer uses them to complete the names of
 * opponents and to tie a line of a match record to the right person.
 */
export const clubSquadPlayers = mysqlTable(
  'club_squad_players',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    clubId: int('club_id', { unsigned: true })
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    sourceName: varchar('name', { length: playerNameMaxLength }).notNull(),
    personId: int('person_id', { unsigned: true }).references(() => persons.id, { onDelete: 'set null' }),
    shirtNumber: int('shirt_number', { unsigned: true }),
    position: mysqlEnum('position', playerPositions),
    readAt: datetime('read_at').notNull(),
  },
  (table) => [
    unique('club_squad_players_club_name_unique').on(table.clubId, table.sourceName),
    index('club_squad_players_person_id_idx').on(table.personId),
  ],
)

export type ClubSquadPlayer = typeof clubSquadPlayers.$inferSelect

/**
 * The health of the import of the squad of a club (#1541), one row per club, like
 * `squad_imports` has one per season: the last success, the last outcome, the failed reads in
 * a row, the last error and warning, and `retry_at`, when the import may ask for the article
 * again. Times are UTC.
 */
export const clubSquadImports = mysqlTable('club_squad_imports', {
  clubId: int('club_id', { unsigned: true })
    .primaryKey()
    .references(() => clubs.id, { onDelete: 'cascade' }),
  lastSuccessAt: datetime('last_success_at'),
  lastOutcome: mysqlEnum('last_outcome', matchImportOutcomes).notNull(),
  failuresInARow: int('failures_in_a_row', { unsigned: true }).notNull().default(0),
  lastError: varchar('last_error', { length: reasonMaxLength }),
  lastErrorAt: datetime('last_error_at'),
  lastWarning: varchar('last_warning', { length: reasonMaxLength }),
  lastWarningAt: datetime('last_warning_at'),
  retryAt: datetime('retry_at'),
})

export type ClubSquadImport = typeof clubSquadImports.$inferSelect

/** The levels of the chance that the list of players of a season is the whole squad (#745). */
export const squadCompletenessLevels = ['onbekend', 'weinig', 'deels', 'bijna', 'compleet'] as const

export type SquadCompletenessLevel = (typeof squadCompletenessLevels)[number]

/** One check of the chance, as it is stored: what it was, how it came out and why. */
export type StoredCompletenessCheck = {
  detail: string
  name: 'goals' | 'matches' | 'scorers' | 'size'
  outcome: 'failed' | 'passed' | 'unavailable'
}

/**
 * The chance that the list of players of a season holds the whole squad, worked out by the
 * importer (#746). A season without players has no row; the site reads that as `onbekend`.
 * `matches_total` and `goals_total` are the sums the table of the season gave, which are only
 * known while the page is read: they stay empty when the page had none.
 */
export const squadCompleteness = mysqlTable(
  'squad_completeness',
  {
    season: varchar('season', { length: matchLimits.season }).primaryKey(),
    probability: smallint('probability', { unsigned: true }).notNull(),
    level: mysqlEnum('level', squadCompletenessLevels).notNull(),
    playerCount: int('player_count', { unsigned: true }).notNull(),
    bestSource: mysqlEnum('best_source', playerSources).notNull(),
    matchesTotal: int('matches_total', { unsigned: true }),
    goalsTotal: int('goals_total', { unsigned: true }),
    checks: json('checks').$type<StoredCompletenessCheck[]>().notNull(),
    calculatedAt: datetime('calculated_at').notNull(),
  },
  (table) => [check('squad_completeness_probability_range', sql`${table.probability} between 0 and 100`)],
)

export type SquadCompletenessRow = typeof squadCompleteness.$inferSelect

/**
 * The seasons whose squad the editors marked as complete in the admin (issue 1675), one row per
 * season: who marked it and when. The mark belongs to the season and to no player, so no import
 * touches it, and the calculation of `squad_completeness` reads it. `marked_by` is empty when
 * the account is gone. Taking the mark back removes the row.
 */
export const squadCompleteMarks = mysqlTable('squad_complete_marks', {
  season: varchar('season', { length: matchLimits.season }).primaryKey(),
  markedBy: int('marked_by', { unsigned: true }).references(() => adminUsers.id, { onDelete: 'set null' }),
  markedAt: datetime('marked_at').notNull(),
})

export type SquadCompleteMarkRow = typeof squadCompleteMarks.$inferSelect

/**
 * What a person of the staff does. The list grows with the roles we keep, such as
 * `assistant-coach`.
 */
export const staffRoles = ['coach'] as const

export type StaffRole = (typeof staffRoles)[number]

/**
 * How exactly a date of the staff is known: the `day`, only the `month` or only the `year`. A
 * date known to the month or the year is stored as the first day of that month or year, and the
 * precision says the real day is somewhere in it.
 */
export const datePrecisions = ['day', 'month', 'year'] as const

export type DatePrecision = (typeof datePrecisions)[number]

/** The most characters a column of `staff` holds. */
export const staffLimits = { name: 100, note: 500, wikipediaPage: wikipediaPageMaxLength }

/**
 * The staff of sc Heerenveen 1 (men), one row per period of a person in a role, from the Dutch
 * Wikipedia. A person with two periods, such as Foppe de Haan, has two rows. `role` is `coach`
 * for a head coach, and the only role for now. `wikipedia_page` is the title of the person's
 * page, empty when there is none. `end_date` is the last day of the period, empty for a person
 * who is still in service, and then so is `end_precision`. A date the source gives to the month
 * or the year only is not made exact: see `DatePrecision`. `interim` is true for a person who
 * stood in. `note` is a short remark in our own words, such as what the source leaves open.
 * The rows come from the seed (`seedStaff`).
 */
export const staff = mysqlTable(
  'staff',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    role: mysqlEnum('role', staffRoles).notNull(),
    name: varchar('name', { length: staffLimits.name }).notNull(),
    wikipediaPage: varchar('wikipedia_page', { length: staffLimits.wikipediaPage }),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    startPrecision: mysqlEnum('start_precision', datePrecisions).notNull(),
    endDate: date('end_date', { mode: 'string' }),
    endPrecision: mysqlEnum('end_precision', datePrecisions),
    interim: boolean('interim').notNull().default(false),
    note: varchar('note', { length: staffLimits.note }),
  },
  (table) => [
    unique('staff_role_name_start_date_unique').on(table.role, table.name, table.startDate),
    index('staff_role_start_date_idx').on(table.role, table.startDate),
    check('staff_end_not_before_start', sql`${table.endDate} is null or ${table.endDate} >= ${table.startDate}`),
    check('staff_end_precision_with_end_date', sql`(${table.endDate} is null) = (${table.endPrecision} is null)`),
    check(
      'staff_start_date_fits_precision',
      sql`(${table.startPrecision} = 'day') or (${table.startPrecision} = 'month' and dayofmonth(${table.startDate}) = 1) or (${table.startPrecision} = 'year' and dayofyear(${table.startDate}) = 1)`,
    ),
    check(
      'staff_end_date_fits_precision',
      sql`${table.endDate} is null or (${table.endPrecision} = 'day') or (${table.endPrecision} = 'month' and dayofmonth(${table.endDate}) = 1) or (${table.endPrecision} = 'year' and dayofyear(${table.endDate}) = 1)`,
    ),
  ],
)

export type NewStaff = typeof staff.$inferInsert

export type StaffMember = typeof staff.$inferSelect

/**
 * Where a line of the staff of a season comes from: `jubileumboek` is a line of the list of the
 * command `import:staff-list`, and `redactie` one the editors added or changed themselves.
 */
export const seasonStaffSources = ['jubileumboek', 'redactie'] as const

export type SeasonStaffSource = (typeof seasonStaffSources)[number]

/** The most characters a column of `staff_functions` and `season_staff` holds. */
export const seasonStaffLimits = { function: 60, name: staffLimits.name }

/**
 * What a member of the staff of a season does (issue 3048), with the word for one and for more
 * people. `position` is the place of the function in the order the site shows them in, the
 * lowest first. The head coaches are not one of them: they come from the periods in `staff`.
 * `source` says who made the function; the command leaves the words of a function of the
 * editors as they are.
 */
export const staffFunctions = mysqlTable('staff_functions', {
  id: int('id', { unsigned: true }).autoincrement().primaryKey(),
  singular: varchar('singular', { length: seasonStaffLimits.function }).notNull().unique(),
  plural: varchar('plural', { length: seasonStaffLimits.function }).notNull(),
  position: smallint('position', { unsigned: true }).notNull(),
  source: mysqlEnum('source', seasonStaffSources).notNull(),
})

export type StaffFunction = typeof staffFunctions.$inferSelect

/**
 * The staff of sc Heerenveen 1 (men) per season, without dates, one row per person and function
 * (issue 3048): a person with two functions in a season has two rows.
 *
 * The command `import:staff-list` writes and removes the rows with the source `jubileumboek`
 * and leaves every row with the source `redactie` as it is. So a change of the editors takes
 * that source. A line the editors take away is not deleted: it stays with `removed` on and the
 * source `redactie`, so the command doesn't put it back, and adding the same person again turns
 * `removed` off. A change of the name (other than its capitals or accents) or of the function
 * leaves such a removed row with the old values behind, next to the new one.
 */
export const seasonStaff = mysqlTable(
  'season_staff',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    functionId: int('function_id', { unsigned: true })
      .notNull()
      .references(() => staffFunctions.id),
    name: varchar('name', { length: seasonStaffLimits.name }).notNull(),
    source: mysqlEnum('source', seasonStaffSources).notNull(),
    removed: boolean('removed').notNull().default(false),
  },
  (table) => [
    unique('season_staff_season_function_id_name_unique').on(table.season, table.functionId, table.name),
    check('season_staff_removed_by_editors', sql`${table.removed} = false or ${table.source} = 'redactie'`),
  ],
)

export type SeasonStaffRow = typeof seasonStaff.$inferSelect

/** What a mark that a gap is not available can belong to: for now only a person (#1308). */
export const unavailableSubjects = ['person'] as const

/** The facts of a person that an editor can mark as not available (#1308). */
export const unavailableFields = ['wikipedia', 'geboren'] as const

export type UnavailableField = (typeof unavailableFields)[number]

/**
 * A gap that nobody can fill, marked by an editor as not available (#1308): a person without a
 * Wikipedia page or without a known birth date. One row for one fact of one subject, so a
 * person
 * can have a page missing and a birth date known. `subject_id` is the number of the person; it
 * has no foreign key, so a later subject (a match, see #1295) can share the table. `checked_on`
 * is the day the editor marked the gap or last said it was still not available (UTC), and
 * nothing expires by itself. A row never hides a fact that exists: the work tables ignore it
 * when the field has a value, and the import and the editors' form delete it when a value
 * comes (`clearFilledMarks`).
 */
export const unavailableMarks = mysqlTable(
  'unavailable_marks',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    subject: mysqlEnum('subject', unavailableSubjects).notNull(),
    subjectId: int('subject_id', { unsigned: true }).notNull(),
    field: mysqlEnum('field', unavailableFields).notNull(),
    checkedOn: date('checked_on', { mode: 'string' }).notNull(),
    userId: int('user_id', { unsigned: true }).references(() => adminUsers.id, { onDelete: 'set null' }),
  },
  (table) => [
    unique('unavailable_marks_subject_subject_id_field_unique').on(table.subject, table.subjectId, table.field),
  ],
)

/**
 * Where the ratings of a player come from: `oude-fansite` are the ratings that visitors of the
 * old fansite gave from 2001 to 2007 (issue 1465), `fans` the ratings of the Uitblinker of
 * today (issue 1470).
 */
export const ratingSources = ['oude-fansite', 'fans'] as const

export type RatingSource = (typeof ratingSources)[number]

/**
 * The lowest and the highest average of a player or a coach in a match, in a season, or in the
 * archive of the Fansite, where visitors gave grades from 1 to 10.
 */
export const ratingLimits = { maxGrade: 10, minGrade: 1 } as const

/**
 * The lowest and the highest grade a supporter can give today (issue 1956): a whole grade from
 * 3 to 9, with or without a half, so 3 to 9.5 in steps of a half.
 */
export const gradeLimits = { maxGrade: 9.5, minGrade: 3 } as const

/** The check of a grade of a supporter: from 3 to 9.5, in steps of a half (issue 1956). */
const gradeCheck = (column: AnyMySqlColumn) =>
  sql`${column} between ${sql.raw(String(gradeLimits.minGrade))} and ${sql.raw(String(gradeLimits.maxGrade))} and ${column} * 2 = floor(${column} * 2)`

/**
 * The average of the ratings that supporters gave one of our players in one match (issues 1465
 * and 1470), with the number of ratings and their spread (the standard deviation, in grades).
 * It holds averages and counts only: who gave a rating is not kept. An average on fewer than
 * five ratings is kept too, and the pages apply the threshold. It goes with the match and with
 * the player.
 */
export const matchPlayerRatings = mysqlTable(
  'match_player_ratings',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    playerId: int('player_id', { unsigned: true })
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    source: mysqlEnum('source', ratingSources).notNull(),
    average: decimal('average', { precision: 4, scale: 2 }).notNull(),
    ratingCount: int('rating_count', { unsigned: true }).notNull(),
    spread: decimal('spread', { precision: 4, scale: 2 }).notNull(),
  },
  (table) => [
    unique('match_player_ratings_match_player_source_unique').on(table.matchId, table.playerId, table.source),
    index('match_player_ratings_player_id_idx').on(table.playerId),
    check('match_player_ratings_count_positive', sql`${table.ratingCount} > 0`),
    check(
      'match_player_ratings_average_in_range',
      sql`${table.average} between ${sql.raw(String(ratingLimits.minGrade))} and ${sql.raw(String(ratingLimits.maxGrade))}`,
    ),
  ],
)

export type MatchPlayerRating = typeof matchPlayerRatings.$inferSelect

/**
 * The average of the ratings that supporters gave the head coach in one match (issues 1502
 * and 1478), with the number of ratings and their spread (the standard deviation, in grades).
 * It has the same columns as `match_player_ratings` and the same source, but it points to a
 * person of `staff` and not to a player. It holds averages and counts only: who gave a rating
 * is not kept.
 */
export const matchCoachRatings = mysqlTable(
  'match_coach_ratings',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    staffId: int('staff_id', { unsigned: true })
      .notNull()
      .references(() => staff.id, { onDelete: 'cascade' }),
    source: mysqlEnum('source', ratingSources).notNull(),
    average: decimal('average', { precision: 4, scale: 2 }).notNull(),
    ratingCount: int('rating_count', { unsigned: true }).notNull(),
    spread: decimal('spread', { precision: 4, scale: 2 }).notNull(),
  },
  (table) => [
    unique('match_coach_ratings_match_staff_source_unique').on(table.matchId, table.staffId, table.source),
    index('match_coach_ratings_staff_id_idx').on(table.staffId),
    check('match_coach_ratings_count_positive', sql`${table.ratingCount} > 0`),
    check(
      'match_coach_ratings_average_in_range',
      sql`${table.average} between ${sql.raw(String(ratingLimits.minGrade))} and ${sql.raw(String(ratingLimits.maxGrade))}`,
    ),
  ],
)

export type MatchCoachRating = typeof matchCoachRatings.$inferSelect

/**
 * The ratings that supporters give the players of the last match in the game Uitblinker (issue
 * 1470): one grade from 3 to 9.5, in halves (issue 1956), for one player of the record of a
 * match, by one supporter. The player is the appearance in the match (`match_appearances`), so
 * a rating goes with the match and its record. A supporter has one row for each appearance,
 * which they can change until the window closes. `supporter_id` is emptied when the account is
 * closed (`ON DELETE SET NULL`), so the grade stays as an anonymous grade, without a link to a
 * person. `blocked` is set when the account is closed while the editors had blocked it (issue
 * 1476), so the grade keeps not counting; it is a mark without a person. When the window
 * closes, the averages go to `match_player_ratings` with the source `fans`. Times are UTC.
 */
export const playerRatings = mysqlTable(
  'player_ratings',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    supporterId: int('supporter_id', { unsigned: true }).references(() => supporters.id, { onDelete: 'set null' }),
    appearanceId: int('appearance_id', { unsigned: true })
      .notNull()
      .references(() => matchAppearances.id, { onDelete: 'cascade' }),
    grade: decimal('grade', { mode: 'number', precision: 3, scale: 1 }).notNull(),
    blocked: boolean('blocked').notNull().default(false),
    createdAt: datetime('created_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    updatedAt: datetime('updated_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
  },
  (table) => [
    unique('player_ratings_supporter_id_appearance_id_unique').on(table.supporterId, table.appearanceId),
    index('player_ratings_appearance_id_idx').on(table.appearanceId),
    check('player_ratings_grade_in_range', gradeCheck(table.grade)),
  ],
)

export type PlayerRating = typeof playerRatings.$inferSelect

/**
 * The rating that a supporter gives the head coach of the last match in the game Uitblinker
 * (issue 1478): one grade from 3 to 9.5, in halves (issue 1956), for one match, by one
 * supporter. `staff_id` is the head coach of that match when the grade was given. A supporter
 * has one row for each match, which they can change until the window closes. `supporter_id` is
 * emptied when the account is closed (`ON DELETE SET NULL`), so the grade stays as an anonymous
 * grade. `blocked` is set when the
 * account is closed while the editors had blocked it (issue 1479), as for `player_ratings`.
 * When the window closes, the average goes to `match_coach_ratings` with the source `fans`.
 * Times are UTC.
 */
export const coachRatings = mysqlTable(
  'coach_ratings',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    supporterId: int('supporter_id', { unsigned: true }).references(() => supporters.id, { onDelete: 'set null' }),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    staffId: int('staff_id', { unsigned: true })
      .notNull()
      .references(() => staff.id, { onDelete: 'cascade' }),
    grade: decimal('grade', { mode: 'number', precision: 3, scale: 1 }).notNull(),
    blocked: boolean('blocked').notNull().default(false),
    createdAt: datetime('created_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
    updatedAt: datetime('updated_at')
      .notNull()
      .default(sql`(UTC_TIMESTAMP())`),
  },
  (table) => [
    unique('coach_ratings_supporter_id_match_id_unique').on(table.supporterId, table.matchId),
    index('coach_ratings_match_id_idx').on(table.matchId),
    index('coach_ratings_staff_id_idx').on(table.staffId),
    check('coach_ratings_grade_in_range', gradeCheck(table.grade)),
  ],
)

export type CoachRating = typeof coachRatings.$inferSelect

/** Where the counts of predictions come from: the old fansite, 2001 to 2007 (issue 1457). */
export const predictionCountSources = ['oude-fansite'] as const

export type PredictionCountSource = (typeof predictionCountSources)[number]

/** The two scores a supporter predicted: the half-time score and the full-time score. */
export const predictionCountKinds = ['half_time', 'full_time'] as const

export type PredictionCountKind = (typeof predictionCountKinds)[number]

/**
 * How many supporters of the old fansite predicted one score in one match (issue 1457): one row
 * for each match, kind of score (half-time or full-time) and score, home first. It holds counts
 * only: who predicted is not kept, and not when. The number of predictions of a match is the
 * sum of its full-time rows. It goes with the match.
 */
export const matchPredictionCounts = mysqlTable(
  'match_prediction_counts',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    matchId: int('match_id', { unsigned: true })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    source: mysqlEnum('source', predictionCountSources).notNull(),
    kind: mysqlEnum('kind', predictionCountKinds).notNull(),
    home: smallint('home', { unsigned: true }).notNull(),
    away: smallint('away', { unsigned: true }).notNull(),
    predictionCount: int('prediction_count', { unsigned: true }).notNull(),
  },
  (table) => [
    unique('match_prediction_counts_score_unique').on(table.matchId, table.source, table.kind, table.home, table.away),
    check('match_prediction_counts_count_positive', sql`${table.predictionCount} > 0`),
  ],
)

export type MatchPredictionCount = typeof matchPredictionCounts.$inferSelect

/**
 * The season ratings of 1998/99 to 2000/01 (issue 1465): the old fansite kept an average for a
 * player per season then, without matches and without the number of ratings, so they cannot be
 * worked out from `match_player_ratings`. The name is kept next to the player, because a
 * player of those seasons is not always in `players`.
 */
export const oldSeasonRatings = mysqlTable(
  'old_season_ratings',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    season: varchar('season', { length: matchLimits.season }).notNull(),
    playerId: int('player_id', { unsigned: true }).references(() => players.id, { onDelete: 'set null' }),
    name: varchar('name', { length: playerNameMaxLength }).notNull(),
    average: decimal('average', { precision: 4, scale: 2 }).notNull(),
  },
  (table) => [
    unique('old_season_ratings_season_name_unique').on(table.season, table.name),
    check(
      'old_season_ratings_average_in_range',
      sql`${table.average} between ${sql.raw(String(ratingLimits.minGrade))} and ${sql.raw(String(ratingLimits.maxGrade))}`,
    ),
  ],
)

export type OldSeasonRating = typeof oldSeasonRatings.$inferSelect

/** Where a quiz of the Fankwis comes from: the archive of the old fansite or the editors. */
export const quizSources = ['oude-fansite', 'redactie'] as const

export type QuizSource = (typeof quizSources)[number]

/** Whether a quiz is shown (`published`) or still being made (`draft`). */
export const quizStatuses = ['draft', 'published'] as const

export type QuizStatus = (typeof quizStatuses)[number]

/** The most characters of the texts of a quiz of the editors. The admin checks them. */
export const quizLimits = { answer: 200, closingText: 2000, intro: 2000, question: 500 }

/**
 * A quiz of the Fankwis (issue 1480): one month with its questions. The archive of the old
 * fansite fills it with `oude-fansite` quizzes; the editors write a monthly quiz with
 * `redactie` in the admin (issue 1481), with an introduction and a closing text in plain text.
 * `participants` is how many took part, with their average score over the questions in tenths
 * (41 is 4,1). A quiz of the editors with participants is locked: its questions no longer
 * change. The table keeps nothing of a person; what a supporter sends in is in `quiz_entries`.
 */
export const quizzes = mysqlTable(
  'quizzes',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    year: smallint('year', { unsigned: true }).notNull(),
    month: tinyint('month', { unsigned: true }).notNull(),
    source: mysqlEnum('source', quizSources).notNull(),
    status: mysqlEnum('status', quizStatuses).notNull(),
    participants: int('participants', { unsigned: true }),
    averageScoreTenths: smallint('average_score_tenths', { unsigned: true }),
    intro: varchar('intro', { length: quizLimits.intro }),
    closingText: varchar('closing_text', { length: quizLimits.closingText }),
  },
  (table) => [
    unique('quizzes_year_month_unique').on(table.year, table.month),
    check('quizzes_month_in_range', sql`${table.month} between 1 and 12`),
    check('quizzes_average_in_range', sql`${table.averageScoreTenths} is null or ${table.averageScoreTenths} <= 100`),
  ],
)

export type Quiz = typeof quizzes.$inferSelect

/**
 * A question of a quiz: its place in the quiz (the old quiz had ten, and a question that is
 * left out leaves a gap), the text, four answers, the place of the right one (1 to 4) and, for
 * an old question, the percentage of visitors who chose each answer. Without visitors the
 * percentages are null. A draft of the editors may have an empty text or answers and no right
 * answer yet. With `allCorrect` the editors cancelled a bad question, so every answer counts.
 */
export const quizQuestions = mysqlTable(
  'quiz_questions',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    quizId: int('quiz_id', { unsigned: true })
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    position: tinyint('position', { unsigned: true }).notNull(),
    text: varchar('text', { length: 1000 }).notNull(),
    answers: json('answers').$type<[string, string, string, string]>().notNull(),
    correctAnswer: tinyint('correct_answer', { unsigned: true }),
    allCorrect: boolean('all_correct').notNull().default(false),
    percentages: json('percentages').$type<[number, number, number, number] | null>(),
  },
  (table) => [
    unique('quiz_questions_position_unique').on(table.quizId, table.position),
    check('quiz_questions_position_in_range', sql`${table.position} between 1 and 10`),
    check('quiz_questions_correct_in_range', sql`${table.correctAnswer} between 1 and 4`),
    check('quiz_questions_four_answers', sql`json_length(${table.answers}) = 4`),
  ],
)

export type QuizQuestion = typeof quizQuestions.$inferSelect

/**
 * What a supporter sent in for a quiz of the editors (issue 1482): the place (1 to 4) of the
 * chosen answer of each of the ten questions, in their order, and the score the server counted
 * at that moment. A supporter has one row for each quiz and can't change it. `supporter_id` is
 * emptied when the account is closed (`ON DELETE SET NULL`), so the answers stay without a link
 * to a person. `blocked` is set when the account is closed while the editors had blocked it, so
 * the entry can be left out of the figures of the month. Times are UTC.
 */
export const quizEntries = mysqlTable(
  'quiz_entries',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    supporterId: int('supporter_id', { unsigned: true }).references(() => supporters.id, { onDelete: 'set null' }),
    quizId: int('quiz_id', { unsigned: true })
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    answers: json('answers').$type<number[]>().notNull(),
    score: tinyint('score', { unsigned: true }).notNull(),
    blocked: boolean('blocked').notNull().default(false),
    submittedAt: datetime('submitted_at').notNull(),
  },
  (table) => [
    unique('quiz_entries_supporter_id_quiz_id_unique').on(table.supporterId, table.quizId),
    index('quiz_entries_quiz_id_idx').on(table.quizId),
    check('quiz_entries_score_in_range', sql`${table.score} <= 10`),
    check('quiz_entries_ten_answers', sql`json_length(${table.answers}) = 10`),
  ],
)

export type QuizEntry = typeof quizEntries.$inferSelect

/** The forms a message of a visitor comes from (issue 2579). */
export const readerMessageForms = ['help', 'contact'] as const

export type ReaderMessageForm = (typeof readerMessageForms)[number]

/** The most characters of the note of the editors at a message. */
export const readerMessageNoteMaxLength = 500

/**
 * What visitors send with the forms Help mee and Contact (issue 2579), for the editors in
 * Beheer. The site adds the rows and the editors handle them; the importer removes a row a year
 * after it was sent. It holds what a visitor typed, a name and an address too, so no dump or
 * copy gets its rows (see `structureOnlyTables` in backup.ts). Times are UTC.
 */
export const readerMessages = mysqlTable(
  'reader_messages',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    form: mysqlEnum('form', readerMessageForms).notNull(),
    message: varchar('message', { length: 2000 }).notNull(),
    name: varchar('name', { length: 100 }),
    email: varchar('email', { length: 254 }),
    // Of Help mee: the page the message is about, when it is known.
    pagePath: varchar('page_path', { length: 255 }),
    pageName: varchar('page_name', { length: 255 }),
    // Of Contact: the subject as the visitor read it, and the link.
    subject: varchar('subject', { length: 100 }),
    link: varchar('link', { length: 2000 }),
    note: varchar('note', { length: readerMessageNoteMaxLength }).notNull().default(''),
    sentAt: datetime('sent_at').notNull(),
    handledAt: datetime('handled_at'),
  },
  (table) => [index('reader_messages_sent_at_idx').on(table.sentAt)],
)

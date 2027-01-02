import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

// Goes through every page, route and server action of the admin and shows that a call without a
// session is refused. The files are found by looking in the folders, so nobody has to remember
// to add a new action to a list: a new page, route or action that does not start with
// requireRole fails here, as a call without a session that is not sent to the login page.

class Redirect extends Error {
  readonly url: string

  constructor(url: string) {
    super(`redirect to ${url}`)
    this.url = url
  }
}

// Nobody has a cookie, and the database must stay untouched: a call without a session is
// refused before it asks anything.
vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve({ get: () => undefined, set: () => undefined }),
  headers: () => Promise.resolve(new Headers()),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
  redirect: (url: string) => {
    throw new Redirect(url)
  },
}))
vi.mock('next/server', () => ({ after: () => undefined }))
vi.mock('../database', () => ({
  getDatabase: () => {
    throw new Error('the database was used without a session')
  },
}))

const src = path.resolve(import.meta.dirname, '..')
const admin = path.join(src, 'app/beheer')

/**
 * The pages and actions that anybody may call: the way in to the admin, the forms Contact and
 * Help mee, and the actions of supporters: signing up, logging in, and logging out, which
 * requireSupporter guards (src/fans/routes.test.ts goes through /fans). Every other page, route
 * and action needs requireRole, wherever it is: a new action outside /beheer must be named
 * here, on purpose.
 */
const open = [
  'app/beheer/inloggen/actions.ts',
  'app/beheer/inloggen/bevestigen/page.tsx',
  'app/beheer/inloggen/page.tsx',
  'app/beheer/inloggen/verstuurd/page.tsx',
  'app/contact/actions.ts',
  'app/fans/aanmelden/actions.ts',
  'app/fans/fan-e-tribune/spelers/[speler]/actions.ts',
  'app/fans/fan-e-tribune/wedstrijden/[seizoen]/[wedstrijd]/actions.ts',
  'app/fans/fankwis/[maand]/actions.ts',
  'app/fans/fankwis/actions.ts',
  'app/fans/fjouwer/actions.ts',
  'app/fans/foarsizzing/actions.ts',
  'app/fans/herinnering/uitzetten/actions.ts',
  'app/fans/inloggen/actions.ts',
  'app/fans/mijn-account/actions.ts',
  'app/fans/utblinker/actions.ts',
  'app/meehelpen/actions.ts',
]

/** Every file under a folder, as paths relative to src with forward slashes. */
function filesUnder(folder: string) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(src, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .toSorted()
}

const sourceFiles = filesUnder(src).filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$/.test(file))
const text = (file: string) => readFileSync(path.join(src, file), 'utf8')

/** The pages and routes under /beheer. */
const routes = filesUnder(admin).filter((file) => /(^|\/)(page\.tsx|route\.ts)$/.test(file))

/**
 * The files with server actions, anywhere in the site: a `'use server'` at the start of the
 * file or of a function.
 */
const actionFiles = sourceFiles.filter((file) => /^\s*(?:'use server'|"use server")/m.test(text(file)))

/**
 * The functions a module exports: an action, the default export of a page, or the handler of a
 * route.
 */
async function exportedFunctions(file: string) {
  const module = (await import(/* @vite-ignore */ path.join(src, file))) as Record<string, unknown>

  return Object.entries(module).filter(
    (entry): entry is [string, (...args: unknown[]) => unknown] => typeof entry[1] === 'function',
  )
}

describe('the admin', () => {
  it('has pages, routes and actions to go through', () => {
    expect(routes.length).toBeGreaterThanOrEqual(4)
    expect(actionFiles).toContain('app/beheer/actions.ts')
    // The actions that change items: they are the ones that must never be open (see the next
    // tests).
    expect(actionFiles).toContain('app/beheer/berichten/actions.ts')
    expect(routes).toContain('app/beheer/berichten/page.tsx')
    // The articles: the actions that write them and the pages that show a draft.
    expect(actionFiles).toContain('app/beheer/artikelen/actions.ts')
    // The matches and the record of a match: the actions that write them and the screens.
    expect(actionFiles).toEqual(
      expect.arrayContaining([
        'app/beheer/wedstrijden/actions.ts',
        'app/beheer/wedstrijden/[id]/citaten/actions.ts',
        'app/beheer/wedstrijden/[id]/gegevens/actions.ts',
      ]),
    )
    expect(routes).toEqual(
      expect.arrayContaining([
        'app/beheer/wedstrijden/[id]/[[...deel]]/page.tsx',
        'app/beheer/wedstrijden/[id]/citaten/page.tsx',
        'app/beheer/wedstrijden/[id]/gegevens/page.tsx',
        'app/beheer/wedstrijden/page.tsx',
      ]),
    )
    expect(routes).toEqual(
      expect.arrayContaining([
        'app/beheer/artikelen/page.tsx',
        'app/beheer/artikelen/nieuw/page.tsx',
        'app/beheer/artikelen/[id]/page.tsx',
        'app/beheer/artikelen/[id]/versies/[nummer]/page.tsx',
        'app/beheer/artikelen/[id]/voorbeeld/page.tsx',
      ]),
    )
  })

  it('names as open only files that exist, and no file that a visitor without a session should not reach', () => {
    expect([...routes, ...actionFiles].filter((file) => open.includes(file)).toSorted()).toEqual(open)
    expect(open.filter((file) => !file.startsWith('app/beheer/inloggen/'))).toEqual([
      'app/contact/actions.ts',
      'app/fans/aanmelden/actions.ts',
      'app/fans/fan-e-tribune/spelers/[speler]/actions.ts',
      'app/fans/fan-e-tribune/wedstrijden/[seizoen]/[wedstrijd]/actions.ts',
      'app/fans/fankwis/[maand]/actions.ts',
      'app/fans/fankwis/actions.ts',
      'app/fans/fjouwer/actions.ts',
      'app/fans/foarsizzing/actions.ts',
      'app/fans/herinnering/uitzetten/actions.ts',
      'app/fans/inloggen/actions.ts',
      'app/fans/mijn-account/actions.ts',
      'app/fans/utblinker/actions.ts',
      'app/meehelpen/actions.ts',
    ])
  })

  it('calls requireRole in every page, route and action that is not open', () => {
    const guarded = [...routes, ...actionFiles].filter((file) => !open.includes(file))

    expect(guarded.length).toBeGreaterThan(1)

    for (const file of guarded) {
      expect(text(file), `${file} does not call requireRole`).toMatch(/\brequireRole\(/)
    }
  })

  it('lets an author in only at his articles, the Fankwis and his account, and only the owner to the accounts', () => {
    // Issue 1156: every other page, route and action asks for the owner or an editor. The
    // articles check on top that an author reaches, publishes and withdraws only his own (see
    // artikelen/actions.ts); the tests of those files show it. The Fankwis is for every role
    // (issue 1481).
    const forEveryRole = [
      'app/beheer/actions.ts',
      'app/beheer/artikelen/[id]/page.tsx',
      'app/beheer/artikelen/[id]/versies/[nummer]/page.tsx',
      'app/beheer/artikelen/[id]/voorbeeld/page.tsx',
      'app/beheer/artikelen/actions.ts',
      'app/beheer/artikelen/nieuw/page.tsx',
      'app/beheer/artikelen/page.tsx',
      'app/beheer/fantest/[id]/page.tsx',
      'app/beheer/fantest/[id]/voorbeeld/page.tsx',
      'app/beheer/fantest/actions.ts',
      'app/beheer/fantest/nieuw/page.tsx',
      'app/beheer/fantest/page.tsx',
      'app/beheer/mijn-account/page.tsx',
      'app/beheer/page.tsx',
    ]
    const forTheOwner = [
      'app/beheer/accounts/[id]/page.tsx',
      'app/beheer/accounts/actions.ts',
      'app/beheer/accounts/nieuw/page.tsx',
      'app/beheer/accounts/page.tsx',
      'app/beheer/bezoek/page.tsx',
      'app/beheer/stand/page.tsx',
      'app/beheer/supporters/adressen/actions.ts',
      'app/beheer/supporters/adressen/page.tsx',
      'app/beheer/thema/actions.ts',
      'app/beheer/thema/page.tsx',
    ]
    const roles = (file: string) =>
      [...text(file).matchAll(/\brequireRole\(([^)]*)\)/g)].map(([, args]) => args?.trim())
    const guarded = [...routes, ...actionFiles].filter((file) => !open.includes(file))

    for (const file of guarded) {
      const found = new Set(roles(file))
      const allowed = forTheOwner.includes(file)
        ? ["'owner'"]
        : forEveryRole.includes(file)
          ? ['...adminRoles', '...editorRoles', "'owner', 'editor'"]
          : ['...editorRoles', "'owner', 'editor'"]

      expect(
        [...found].filter((args) => !allowed.includes(args ?? '')),
        file,
      ).toEqual([])
    }

    expect(guarded).toEqual(expect.arrayContaining([...forEveryRole, ...forTheOwner]))
  })

  it.each(routes.filter((file) => !open.includes(file)))('refuses a call without a session to %s', async (file) => {
    const handlers = await exportedFunctions(file)
    const calls = handlers.filter(([name]) => name === 'default' || /^(?:DELETE|GET|PATCH|POST|PUT)$/.test(name))

    expect(calls.length, `${file} exports no page or handler`).toBeGreaterThan(0)

    for (const [name, handler] of calls) {
      await expect(
        Promise.resolve().then(() =>
          handler(
            { params: Promise.resolve({}), searchParams: Promise.resolve({}) },
            new Request('http://localhost/beheer'),
          ),
        ),
        `${file} ${name}`,
      ).rejects.toMatchObject({ url: '/beheer/inloggen' })
    }
  })

  it.each(actionFiles.filter((file) => !open.includes(file)))(
    'refuses a call without a session to every action in %s',
    async (file) => {
      const actions = await exportedFunctions(file)

      expect(actions.length, `${file} exports no action`).toBeGreaterThan(0)

      // No arguments: a refusal comes before the arguments are read, so an action that reads
      // them first fails here too.
      for (const [name, action] of actions) {
        await expect(
          Promise.resolve().then(() => action()),
          `${file} ${name}`,
        ).rejects.toMatchObject({
          url: '/beheer/inloggen',
        })
      }
    },
  )
})

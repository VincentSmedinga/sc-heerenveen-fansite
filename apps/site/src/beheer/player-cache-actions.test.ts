import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// The pages of players are kept in memory (#2367). This test reads the actions of the admin and
// fails for one that neither forgets them nor is named below with the reason it need not. A new
// action has to choose. Only the text of a function is read, so a write counts as covered when
// the function has `forgettingPlayerPages(`, or calls one in the same file that does.

const src = path.resolve(import.meta.dirname, '..')

/** The actions that save nothing the page of a player shows. */
const exempt: Record<string, string> = {
  'accounts/actions.ts': 'accounts of the admin',
  'actions.ts': 'logging out',
  'artikelen/actions.ts': 'articles',
  'berichten/actions.ts': 'items of the news',
  'berichten/mail/[nummer]/actions.ts': 'items of the news',
  'clubs/colour-actions.ts': 'the colour of a club',
  'clubs/kwaliteit/actions.ts': 'the country of a club',
  'fantest/actions.ts': 'the quizzes',
  'inloggen/actions.ts': 'logging in',
  'lezerspost/actions.ts': 'messages of visitors',
  'mijn-account/actions.ts': 'the account of the editor',
  'personen/actions.ts#submitAddSpelling': 'spellings, which no page of a player shows',
  'personen/actions.ts#submitBiographyHints': 'hints for a biography, which no page of a player shows',
  'personen/actions.ts#submitRemoveSpelling': 'spellings, which no page of a player shows',
  'scheidsrechters/actions.ts': 'referees',
  'spelers/actions.ts#submitMarkSquad': 'the mark of a squad',
  'spelers/actions.ts#submitUnmarkSquad': 'the mark of a squad',
  'spelers/kwaliteit/actions.ts#submitKeepSpelling': 'spellings, which no page of a player shows',
  'spelers/kwaliteit/niet-beschikbaar/marks-actions.ts': 'the marks of unavailable fields',
  'spelers/staf/actions.ts': 'the staff of a season, which no page of a player shows',
  'stadions/actions.ts': 'grounds',
  'stadions/stadion/actions.ts': 'grounds',
  'supporters/actions.ts': 'accounts of supporters',
  'supporters/adressen/actions.ts': 'blocked addresses',
  'tribune/actions.ts': 'stories of supporters, which are not kept',
  'wedstrijden/[id]/citaten/actions.ts': 'quotes on the page of a match',
  'wedstrijden/actions.ts#submitHideReport': 'the written report of a match',
  'wedstrijden/actions.ts#submitShowReport': 'the written report of a match',
}

const admin = path.join(src, 'app/beheer')
const actionFiles = readdirSync(admin, { encoding: 'utf8', recursive: true })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => /(^|\/)([\w-]+-)?actions\.ts$/.test(file))
  .toSorted()

/** Whether a function forgets, itself or through one it calls. */
function forgets(name: string, all: ReturnType<typeof functionsOf>, seen = new Set<string>()): boolean {
  const own = all.find((found) => found.name === name)

  if (own === undefined || seen.has(name)) {
    return false
  }
  seen.add(name)

  return (
    own.body.includes('forgettingPlayerPages(') ||
    // The screen "Tekst plakken" saves through the action of the record.
    own.body.includes('submitRecord(matchId') ||
    all.some((other) => other.name !== name && own.body.includes(`${other.name}(`) && forgets(other.name, all, seen))
  )
}

/** The functions at the top of a file, each with its text. */
function functionsOf(text: string) {
  return [...text.matchAll(/^(export )?(?:async )?function (\w+)[\s\S]*?^\}$/gm)].map((found) => ({
    body: found[0],
    exported: found[1] !== undefined,
    name: found[2]!,
  }))
}

const actions = actionFiles.flatMap((file) => {
  const all = functionsOf(readFileSync(path.join(admin, file), 'utf8'))

  return all.filter((found) => found.exported).map(({ name }) => ({ file, forgets: forgets(name, all), name }))
})

describe('the actions of the admin and the kept pages of players', () => {
  it('finds the actions', () => {
    expect(actions.length).toBeGreaterThan(40)
  })

  it('forgets them in every action that is not named as exempt', () => {
    const missing = actions
      .filter(({ file, forgets: done, name }) => !done && !(file in exempt) && !(`${file}#${name}` in exempt))
      .map(({ file, name }) => `${file}#${name}`)

    expect(missing).toEqual([])
  })

  it('finds no export of another kind, which the test above would not see', () => {
    // Every action is written as `export async function`. A type is no action.
    const others = actionFiles.flatMap((file) =>
      [
        ...readFileSync(path.join(admin, file), 'utf8').matchAll(/^export (?!async function |type |interface ).*$/gm),
      ].map(([line]) => `${file}: ${line}`),
    )

    expect(others).toEqual([])
  })

  it('names no exemption that is not there', () => {
    const known = new Set(actions.flatMap(({ file, name }) => [file, `${file}#${name}`]))

    expect(Object.keys(exempt).filter((key) => !known.has(key))).toEqual([])
  })

  it('reads the pages of players in the admin from the database, never from the memory', () => {
    const offenders = [admin, path.join(src, 'beheer')].flatMap((folder) =>
      readdirSync(folder, { encoding: 'utf8', recursive: true })
        .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
        .filter((file) =>
          /\b(loadPlayerPage|loadPlayerSeasons|loadPlayerSeasonFacts|loadAgainstMatches|playerCache)\b/.test(
            readFileSync(path.join(folder, file), 'utf8'),
          ),
        ),
    )

    expect(offenders).toEqual([])
  })
})

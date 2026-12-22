import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

// Every score names the home club first (#2372), so code asks `homeFirst` of the design system
// for the order. This test reads the sources and fails on two figures of ours and theirs that
// are written next to each other without it.
//
// What it does not see, so look at these by eye in a review:
// - figures that have other names, such as `const a = match.goalsFor` or `us` and `them`;
// - a score that is put together with `+`, with `concat` or with another separator than a
//   dash or "tegen", such as `2:1`;
// - two figures in two elements or two cells of a table, or handed to a component as two props;
// - an order chosen with a ternary that writes no figure itself, such as two objects;
// - the importer, whose logs and reports are no part of the site or Beheer.
const repositoryRoot = join(import.meta.dirname, '..', '..', '..')
const roots = ['apps/site/src', 'packages/db/src', 'packages/design-system/src', 'packages/shared/src']

/** A name that holds a figure of ours or of theirs. */
const figure =
  /(?:goalsFor|goalsAgainst|penaltiesFor|penaltiesAgainst|afterNinetyFor|afterNinetyAgainst|halfTimeFor|halfTimeAgainst|\bours\b|\btheirs\b|\.(?:for|against|opponent)\b)/u

/** Two interpolations, of a template or of JSX, with a dash or "tegen" between them. */
const pair = /\$?\{([^{}]*)\}\s*(?:-|–|—|&ndash;| tegen )\s*\$?\{([^{}]*)\}/gu

/** Two values that are joined with a dash or "tegen". */
const joined = /\[([^[\],]+),([^[\]]+)\]\s*\.join\(\s*['"`]\s*(?:-|–|—|tegen)/gu

/**
 * The totals over home and away matches together, which keep our goals first. Each is a part of
 * a line of the file, with the reason.
 */
const allowed: Record<string, { line: string; reason: string }[]> = {
  'apps/site/src/match-search.ts': [
    { line: '${formatNumber(tally.goalsFor)}–${formatNumber(tally.goalsAgainst)}', reason: 'the goals of all found' },
    { line: "`Uitslag ${filters.ours ?? '?'}–${filters.theirs ?? '?'}`", reason: 'a filter over home and away' },
    { line: "`${filters.ours ?? ''}–${filters.theirs ?? ''}`", reason: 'a filter over home and away' },
    { line: "uitslag ${filters.ours ?? '?'}–${filters.theirs ?? '?'}", reason: 'a filter over home and away' },
  ],
  'apps/site/src/matches.ts': [{ line: '`${goalsFor}–${goalsAgainst} ${outcome}`', reason: 'a key, never shown' }],
  'apps/site/src/MatchPreviewViews.tsx': [
    { line: 'doelpunten ${form.goalsFor}–${form.goalsAgainst}', reason: 'the goals of the last matches' },
    { line: 'doelpunten ${tally.goalsFor}–${tally.goalsAgainst}', reason: 'the goals of all meetings' },
  ],
  'apps/site/src/MatchViews.tsx': [
    { line: '`${goalsFor}–${goalsAgainst}`.length', reason: 'a score counted over home and away' },
    { line: 'label: `${goalsFor}–${goalsAgainst}`', reason: 'a score counted over home and away' },
    { line: '`${formatNumber(goals.for)}–${formatNumber(goals.against)}`', reason: 'the goals of all matches' },
  ],
  'apps/site/src/statistics-key-figures.ts': [
    { line: '${formatNumber(total.goalsFor)}–${formatNumber(total.goalsAgainst)}', reason: 'the goals of all matches' },
  ],
  'apps/site/src/table-values.ts': [
    { line: '${formatNumber(goalsFor)}–${formatNumber(goalsAgainst)}', reason: 'the goals of all matches' },
  ],
  'apps/site/src/ThemeLinks.tsx': [
    { line: '${formatNumber(total.goalsFor)}–${formatNumber(total.goalsAgainst)}', reason: 'the goals of all matches' },
  ],
}

const isSource = (name: string) => /\.(?:ts|tsx)$/u.test(name) && !/\.(?:test|spec|stories)\.tsx?$/u.test(name)

const sourceFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourceFiles(path)
    return isSource(entry.name) ? [path] : []
  })

/** The lines of a text that write two figures next to each other, as `number: line`. */
export function findScores(text: string): { line: string; number: number }[] {
  return text.split('\n').flatMap((line, index) => {
    const written = [...line.matchAll(pair), ...line.matchAll(joined)].some(
      ([, first = '', second = '']) => figure.test(first) && figure.test(second),
    )

    return written ? [{ line: line.trim(), number: index + 1 }] : []
  })
}

const files = roots.flatMap((root) =>
  sourceFiles(join(repositoryRoot, root)).map((path) => ({
    path: relative(repositoryRoot, path),
    scores: findScores(readFileSync(path, 'utf8')),
  })),
)

describe('the order of a score', () => {
  it('finds a score that is written with our figures and theirs', () => {
    for (const line of [
      '`${match.goalsFor}–${match.goalsAgainst}`',
      '`${ours}-${theirs}`',
      '`${plan.halfTime.for} - ${plan.halfTime.against}`',
      '<p>{match.penaltiesFor}–{match.penaltiesAgainst}</p>',
      '`${formatNumber(goalsAgainst)} tegen ${formatNumber(goalsFor)}`',
      "[match.afterNinetyFor, match.afterNinetyAgainst].join('–')",
      "home ? `${ours}–${theirs}` : ''",
    ]) {
      expect(findScores(line), line).toHaveLength(1)
    }
  })

  it('leaves a score in the order of homeFirst and other pairs alone', () => {
    for (const line of [
      "homeFirst(match.home, match.goalsFor, match.goalsAgainst).join('–')",
      '`${first}–${second}`',
      '`${round}-${opponent}`',
      '`${goalsFor} voor en ${goalsAgainst} tegen`',
    ]) {
      expect(findScores(line), line).toEqual([])
    }
  })

  it('is asked of homeFirst in every source file', () => {
    const hits = files.flatMap(({ path, scores }) =>
      scores
        .filter(({ line }) => !allowed[path]?.some((entry) => line.includes(entry.line)))
        .map(({ line, number }) => `${path}:${number}: ${line}`),
    )

    expect(hits).toEqual([])
  })

  it('has no line on the list of totals that is gone', () => {
    const gone = Object.entries(allowed).flatMap(([path, entries]) => {
      const scores = files.find((file) => file.path === path)?.scores ?? []

      return entries
        .filter((entry) => !scores.some(({ line }) => line.includes(entry.line)))
        .map((entry) => `${path}: ${entry.line}`)
    })

    expect(gone).toEqual([])
  })
})

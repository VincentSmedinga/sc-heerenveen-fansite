import type { GitHubValue } from '@fansite/db/site-status'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Figure, SiteStatus } from '#src/beheer/site-status-page'

import { SiteCard } from './SiteCard'

// 13:00 in the Netherlands, with figures of a quarter of an hour before.
const now = new Date('2027-01-01T12:00:00Z')
const measured = new Date('2027-01-01T11:45:00Z')

const figure = <Value,>(value: Value, at = measured): Figure<Value> => ({
  failed: false,
  known: { at, value },
  tried: true,
})
const notMeasured = { failed: true, known: undefined, tried: true }
const usage = (percent: number, at = measured) => figure({ limit: 100, used: percent }, at)
const dumps = (takenAt: string, at = measured) => figure([{ bytes: 1, takenAt: new Date(takenAt) }], at)
const failing = (name: string, label = `De feed van ${name}`) => ({
  error: null,
  label,
  name,
  since: measured,
  times: 3,
})

const sha = 'a'.repeat(40)
const deploy = (state: 'failed' | 'passed') => ({ at: measured.toISOString(), seen: '1-1', state })

function github(changes: Partial<GitHubValue> = {}): GitHubValue {
  return {
    checkedAt: measured.toISOString(),
    checks: 'passed',
    deploys: { acceptance: deploy('passed'), production: deploy('passed'), storybook: null },
    environment: 'production',
    main: { sha, version: '1.0.0' },
    pullRequests: { dependabot: 0, open: 0 },
    release: null,
    running: { behind: 0, sha, version: '1.0.0' },
    ...changes,
  }
}

const speed = (fixedPassed: boolean) => ({
  checkedAt: measured.toISOString(),
  result: { fixedPassed, lcp: 900, measuredAt: measured.toISOString(), pages: 6, score: 98 },
  runId: 1,
})

function status(changes: Partial<SiteStatus> = {}, imports: Partial<SiteStatus['imports']> = {}): SiteStatus {
  return {
    backup: dumps('2027-01-01T02:47:00Z'),
    dailyReportSentAt: undefined,
    figuresAt: measured,
    github: figure(github()),
    imports: {
      failing: [],
      feeds: { at: measured, succeeding: 44, total: 44 },
      matches: null,
      runsYesterday: 0,
      squad: null,
      standings: null,
      ...imports,
    },
    lighthouse: figure(speed(true)),
    memory: usage(10),
    storage: usage(20),
    ...changes,
  }
}

const html = (value: SiteStatus, at = now) => renderToStaticMarkup(<SiteCard now={at} status={value} />)
const text = (value: SiteStatus, at = now) =>
  html(value, at)
    .replaceAll(/<span class="[^"]*hf-visually-hidden[^"]*">.*?<\/span>/g, '')
    .replaceAll(/<[^>]+>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    // The last letter of the link of the card stands with its icon.
    .replace('sit e', 'site')

describe('the card Site', () => {
  it('is short and white when all is well', () => {
    const markup = html(status())

    expect(text(status())).toBe(
      'Site Import, back-up, server, versie, snelheid en controles: alles goed. Bijgewerkt om 12:45. Naar Stand van de site',
    )
    expect(markup).toContain('aria-labelledby="site-kop"')
    expect(markup).not.toContain('hf-card-warm')
    expect(markup).not.toContain('Storing')
  })

  it('has a row with a link and a tag for each thing that is wrong, and a sentence for the rest', () => {
    const value = status(
      { storage: usage(86) },
      { failing: [failing('Testkrant')], feeds: { at: measured, succeeding: 43, total: 44 } },
    )
    const markup = html(value)

    expect(text(value)).toBe(
      'Site Import 43 van de 44 feeds goed Storing Server opslag voor 86% vol Storing' +
        ' Back-up, geheugen, versie, snelheid en controles: goed. Bijgewerkt om 12:45. Naar Stand van de site',
    )
    expect(markup).toContain('hf-card-warm')
    // Each link says where it goes, also read on its own.
    expect(markup).toMatch(
      /href="\/beheer\/stand"[^>]*>Import<span class="[^"]*hf-visually-hidden[^"]*"> in Stand van de site/,
    )
  })

  it('names an import without feeds, and several of them by their number', () => {
    const matches = failing('De import van de wedstrijden 2026/27', 'De import van de wedstrijden 2026/27')
    const squad = failing('De import van de selectie 2026/27', 'De import van de selectie 2026/27')

    expect(text(status({}, { failing: [matches] }))).toContain(
      'Import De import van de wedstrijden 2026/27 mislukt Storing',
    )
    expect(text(status({}, { failing: [matches, squad] }))).toContain('Import 2 onderdelen mislukt Storing')
    expect(
      text(
        status({}, { failing: [failing('Testkrant'), matches], feeds: { at: measured, succeeding: 43, total: 44 } }),
      ),
    ).toContain('Import 43 van de 44 feeds goed, de import van de wedstrijden 2026/27 mislukt Storing')
  })

  it('counts usage as a fault above 80 percent only', () => {
    expect(text(status({ memory: usage(80) }))).toContain('alles goed')
    expect(text(status({ memory: usage(81) }))).toContain('Server geheugen voor 81% vol Storing')
  })

  it('wants the dump of last night from the hour of the daily report', () => {
    const yesterday = status({ backup: dumps('2026-12-31T02:47:00Z') })
    const early = new Date('2027-01-01T05:30:00Z')

    expect(text(yesterday)).toContain('Back-up geen nieuwe nachtelijke back-up Storing')
    expect(
      text(
        status({
          backup: dumps('2026-12-31T02:47:00Z', early),
          figuresAt: early,
          memory: usage(1, early),
          storage: usage(1, early),
        }),
        early,
      ),
    ).toContain('alles goed')
    expect(text(status({ backup: figure([]) }))).toContain('Back-up geen nieuwe nachtelijke back-up')
    expect(text(status({}, { failing: [failing('x', 'De back-up van de database')] }))).toContain(
      'Back-up de nachtelijke back-up is mislukt Storing Import, server, versie, snelheid en controles: goed.',
    )
  })

  it('does not call good what could not be measured', () => {
    expect(text(status({ backup: notMeasured, memory: notMeasured, storage: notMeasured }))).toContain(
      'Import, versie, snelheid en controles: goed. Back-up: niet te bepalen. Server: niet te meten.',
    )
    expect(text(status({ memory: notMeasured }))).toContain(
      'Import, back-up, opslag, versie, snelheid en controles: goed. Geheugen: niet te meten.',
    )

    const never = { failed: false, known: undefined, tried: false }
    const empty = status({ backup: never, figuresAt: undefined, memory: never, storage: never })

    expect(text(empty)).toContain(
      'Import, versie, snelheid en controles: goed. Back-up: niet te bepalen. Server: niet te meten.' +
        ' De importer heeft nog niet gemeten.',
    )
    expect(html(empty)).not.toContain('hf-card-warm')
  })

  it('says only that old figures are old', () => {
    const at = new Date('2027-01-01T08:15:00Z')
    const old = status({ figuresAt: at, storage: usage(86, at) })

    expect(text(old)).toBe('Site De cijfers zijn van 09:15. De importer draait mogelijk niet. Naar Stand van de site')
    expect(html(old)).toContain('hf-card-warm')
    // An hour old is not old yet.
    expect(text(status({ figuresAt: new Date('2027-01-01T11:00:00Z') }))).toContain('alles goed')
  })

  it('has a row for a failed deploy, failed checks and failed fixed checks of Lighthouse', () => {
    const value = status({
      github: figure(
        github({
          checks: 'failed',
          deploys: { acceptance: deploy('failed'), production: deploy('passed'), storybook: null },
        }),
      ),
      lighthouse: figure(speed(false)),
    })

    expect(text(value)).toContain(
      'Deploys acceptatie mislukt Storing Controles de controles op main zijn mislukt Storing' +
        ' Snelheid de vaste controles van Lighthouse zijn mislukt Storing Import, back-up en server: goed.',
    )
    expect(html(value)).toContain('hf-card-warm')
  })

  it('does not call good what GitHub did not say, and keeps a failed deploy it did say', () => {
    const never = { failed: false, known: undefined, tried: false }

    expect(text(status({ github: never, lighthouse: never }))).toContain(
      'Import, back-up en server: goed. Versie, snelheid en controles: niet te bepalen.',
    )

    const failedDeploy = github({
      deploys: { acceptance: null, production: deploy('failed'), storybook: null },
    })

    expect(text(status({ github: { ...figure(failedDeploy), failed: true } }))).toContain(
      'Deploys productie mislukt Storing',
    )
  })
})

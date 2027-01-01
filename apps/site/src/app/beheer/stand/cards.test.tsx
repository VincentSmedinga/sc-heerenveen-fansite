import type { GitHubValue } from '@fansite/db/site-status'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Figure, SiteStatus } from '#src/beheer/site-status-page'

import { waitingRelease } from '#src/beheer/site-status-page'

import { SpeedCard } from './SpeedCard'
import { VersionCard } from './VersionCard'

// 13:00 in the Netherlands, with figures of a quarter past eleven UTC.
const now = new Date('2027-01-01T12:00:00Z')
const at = new Date('2027-01-01T10:45:00Z')
const sha = 'a'.repeat(40)
const deploy = (state: 'failed' | 'passed') => ({ at: at.toISOString(), seen: '1-1', state })
const never = { failed: false, known: undefined, tried: false }

const figure = <Value,>(value: Value, failed = false): Figure<Value> => ({
  failed,
  known: { at, value },
  tried: true,
})

const github = (changes: Partial<GitHubValue> = {}): GitHubValue => ({
  checkedAt: at.toISOString(),
  checks: 'passed',
  deploys: { acceptance: deploy('passed'), production: deploy('passed'), storybook: deploy('passed') },
  environment: 'production',
  main: { sha, version: '1.0.0' },
  pullRequests: { dependabot: 1, open: 1 },
  release: { changes: 6, number: 5, version: '99.0.0' },
  running: { behind: 0, sha, version: '1.0.0' },
  ...changes,
})

const speed = (fixedPassed: boolean) => ({
  checkedAt: at.toISOString(),
  result: { fixedPassed, lcp: 900, measuredAt: '2027-01-01T05:17:00.000Z', pages: 6, score: 98 },
  runId: 1,
})

const status = (changes: Partial<SiteStatus>) => ({ github: never, lighthouse: never, ...changes }) as SiteStatus

const textOf = (markup: string) =>
  markup
    .replaceAll(/<span class="[^"]*hf-visually-hidden[^"]*">.*?<\/span>/g, '')
    .replaceAll(/<svg.*?<\/svg>/g, '')
    .replaceAll(/<[^>]+>/g, '|')
    .replaceAll(/[\s|]+/g, ' ')
    .trim()

const version = (value: Figure<GitHubValue> | SiteStatus['github']) =>
  renderToStaticMarkup(<VersionCard now={now} status={status({ github: value })} />)

const speedCard = (value: SiteStatus['lighthouse']) =>
  renderToStaticMarkup(<SpeedCard now={now} status={status({ lighthouse: value })} />)

describe('the card Versie (issue 3065)', () => {
  it('names the version, the release, the deploys, the checks and the pull requests', () => {
    const markup = version(figure(github()))
    const text = textOf(markup)

    expect(text).toContain('Productie versie 1.0.0 · gelijk aan main')
    expect(text).toContain('Updates 99.0.0 wacht op regels')
    expect(text).toContain('Deploys productie, acceptatie en Storybook gelukt')
    expect(text).toContain('Controles op main geslaagd')
    expect(text).toContain('Pull requests 1 open, van Dependabot')
    expect(markup).toContain('href="https://github.com/VincentSmedinga/sc-heerenveen-fansite/pull/5"')
    expect(markup).toContain('href="/updates"')
    expect(markup).toContain('aria-labelledby="versie-kop"')
    expect(markup).not.toContain('hf-card-warm')
  })

  it('says how far the environment is behind, and what went wrong, with a word', () => {
    const markup = version(
      figure(
        github({
          checks: 'failed',
          deploys: { acceptance: deploy('failed'), production: deploy('passed'), storybook: null },
          environment: 'acceptance',
          pullRequests: { dependabot: 1, open: 3 },
          release: null,
          running: { behind: 2, sha, version: '1.0.0' },
        }),
      ),
    )
    const text = textOf(markup)

    expect(text).toContain('Acceptatie versie 1.0.0 · 2 commits achter main')
    expect(text).toContain('Updates bijgewerkt')
    expect(text).toContain('Deploys Storing acceptatie mislukt')
    expect(text).toContain('Controles op main Storing mislukt')
    expect(text).toContain('Pull requests 3 open, waarvan 1 van Dependabot')
    expect(markup).toContain('hf-card-warm')
  })

  it('says that GitHub does not answer, with what was last known', () => {
    expect(textOf(version(figure(github(), true)))).toContain(
      'Versie GitHub antwoordt niet. Laatst bekend: 1.0.0, om 11:45.',
    )
    expect(textOf(version({ failed: true, known: undefined, tried: true }))).toContain('Versie GitHub antwoordt niet.')
    expect(textOf(version(never))).toContain('Versie Nog niet opgehaald.')
  })

  it('keeps a failed deploy it knew of while GitHub does not answer', () => {
    const deploys = { acceptance: null, production: deploy('failed'), storybook: null }
    const markup = version(figure(github({ deploys }), true))

    expect(textOf(markup)).toContain('Deploys Storing productie mislukt')
    expect(markup).toContain('hf-card-warm')
  })

  it('waits for lines only while the version has none', () => {
    const value = status({ github: figure(github()) })

    expect(waitingRelease(value, {})?.version).toBe('99.0.0')
    expect(waitingRelease(value, { '99.0.0': [] })).toBeUndefined()
  })
})

describe('the card Snelheid (issue 3065)', () => {
  it('shows the run with two large figures', () => {
    const markup = speedCard(figure(speed(true)))
    const text = textOf(markup)

    expect(text).toContain('Lighthouse van vandaag 06:17 6 pagina’s, vaste controles geslaagd')
    expect(text).toContain('0,9 s grootste beeld op de telefoon, mediaan 98 score op de telefoon, laagste')
    expect(markup).toContain('/actions/workflows/lighthouse.yml">Naar de ')
    expect(markup).toContain('aria-labelledby="snelheid-kop"')
  })

  it('marks failed checks and a silent GitHub', () => {
    expect(textOf(speedCard(figure(speed(false))))).toContain('Storing 6 pagina’s, vaste controles mislukt')
    expect(textOf(speedCard(figure(speed(true), true)))).toContain(
      'GitHub antwoordt niet. Laatst bekend, om 11:45: Lighthouse van vandaag',
    )
    expect(textOf(speedCard(figure({ ...speed(true), result: null })))).toContain('Nog geen meting.')
  })
})

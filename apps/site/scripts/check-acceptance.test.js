// The check of acceptance after a refresh (see check-acceptance.js). The pages come from a
// `curl` of the test.
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { checkAcceptance } from './check-acceptance.js'

// The answer of src/health.ts.
const healthyText = 'De site en de database zijn in orde.'

let folder
let log

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-check-acceptance-'))
  log = []
})

afterEach(() => {
  rmSync(folder, { force: true, recursive: true })
})

/** Runs the check with a `curl` that answers `/gezondheid` with `answer`, and 403 elsewhere. */
function check(answer) {
  const program = path.join(folder, 'curl')

  writeFileSync(
    program,
    `#!/bin/sh
for last; do :; done
case "$last" in
  */gezondheid) printf '%s\\r\\n\\r\\n%s' "HTTP/1.1 ${answer.status}" '${answer.body}' ;;
  *) printf '%s\\r\\n\\r\\n%s' "HTTP/1.1 403 Forbidden" 'gate' ;;
esac
`,
  )
  chmodSync(program, 0o755)

  return checkAcceptance('https://acc.example.test', {
    env: { PATH: `${folder}:${process.env['PATH']}` },
    log: (line) => log.push(line),
    pause: 1,
    seconds: 0,
  })
}

describe('checkAcceptance', () => {
  it('passes when /gezondheid says the site and the database are in order', async () => {
    assert.equal(await check({ body: healthyText, status: '200 OK' }), true)
  })

  it('fails when /gezondheid does not answer 200', async () => {
    assert.equal(await check({ body: 'Niet in orde.', status: '503 Service Unavailable' }), false)
  })

  it('fails on a 200 that does not say so', async () => {
    assert.equal(await check({ body: 'home', status: '200 OK' }), false)
  })
})

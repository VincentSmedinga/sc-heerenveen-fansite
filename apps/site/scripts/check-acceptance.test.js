// The check of acceptance after a refresh (see check-acceptance.js). The pages come from a
// `curl` of the test.
import assert from 'node:assert/strict'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { checkAcceptance } from './check-acceptance.js'

let folder
let log

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-check-acceptance-'))
  log = []
})

afterEach(() => {
  rmSync(folder, { force: true, recursive: true })
})

/** Runs the check with a `curl` that answers `home` for `/` and `sources` for `/bronnen`. */
function check(home, sources) {
  const program = path.join(folder, 'curl')

  writeFileSync(
    program,
    `#!/bin/sh
for last; do :; done
case "$last" in
  */bronnen) printf '%s\\r\\n\\r\\n%s' "HTTP/1.1 ${sources.status}" '${sources.body}' ;;
  *) printf '%s\\r\\n\\r\\n%s' "HTTP/1.1 ${home.status}" '${home.body}' ;;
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

const sources = { body: '<a href="https://www.lc.nl">LC</a>', status: '200 OK' }

describe('checkAcceptance', () => {
  it('passes when both pages answer 200 and /bronnen shows the real sources', async () => {
    assert.equal(await check({ body: 'home', status: '200 OK' }, sources), true)
  })

  it('fails when the homepage does not answer 200', async () => {
    assert.equal(await check({ body: 'oops', status: '500 Internal Server Error' }, sources), false)
  })

  it('fails when /bronnen does not answer 200', async () => {
    assert.equal(await check({ body: 'home', status: '200 OK' }, { body: 'oops', status: '503 Unavailable' }), false)
  })
})

// Checks that the database for local development (compose.yaml) and the one of every
// workflow run the same version of MariaDB, so that nothing is tried on another version than
// the one we develop on. The files are read as text and found here, so a new workflow counts
// too.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

const root = new URL('../', import.meta.url)
const workflows = readdirSync(new URL('.github/workflows/', root))
  .filter((file) => /\.ya?ml$/u.test(file))
  .map((file) => `.github/workflows/${file}`)

/** The tags of the MariaDB images a file starts; an image without a tag counts as `latest`. */
const versionsIn = (file) =>
  [
    ...readFileSync(new URL(file, root), 'utf8').matchAll(
      /^\s*(?:- )?image:\s*['"]?(?:docker\.io\/library\/)?mariadb(?::([\w.-]+))?(?=['"@\s]|$)/gmu,
    ),
  ].map(([, tag = 'latest']) => ({ file, tag }))

describe('the version of MariaDB', () => {
  const local = versionsIn('compose.yaml')
  const ci = workflows.flatMap(versionsIn)

  it('is found in compose.yaml and in the workflows', () => {
    assert.notEqual(local.length, 0, 'compose.yaml has no MariaDB image')
    assert.notEqual(ci.length, 0, 'no workflow has a MariaDB image')
  })

  it('is the same everywhere', () => {
    const found = [...local, ...ci]

    assert.equal(
      new Set(found.map(({ tag }) => tag)).size,
      1,
      `the versions differ:\n${found.map(({ file, tag }) => `  ${file}: ${tag}`).join('\n')}`,
    )
  })
})

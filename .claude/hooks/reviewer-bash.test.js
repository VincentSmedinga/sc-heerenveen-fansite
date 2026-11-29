// Runs the reviewer's Bash hook with sample commands. Exit code 0 lets a command through; 2
// blocks it.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'node:test'

const hook = join(import.meta.dirname, 'reviewer-bash.js')
const run = (input) => spawnSync(process.execPath, [hook], { encoding: 'utf8', input }).status
const runCommand = (command) => run(JSON.stringify({ tool_input: { command }, tool_name: 'Bash' }))

test('lets the read-only commands through', () => {
  for (const command of [
    'git diff origin/main...HEAD --stat',
    'git log -1 --format=%H',
    'git show HEAD:AGENTS.md',
    'git status',
    'git log --oneline HEAD~3..HEAD^',
    "git log -1 '--format=%s (%an)'",
    "git show 'HEAD:apps/site/src/app/[slug]/page.tsx'",
    'gh issue view 44',
    'gh pr view 52 --json title,body',
    'gh pr view https://github.com/owner/repo/pull/52',
    'gh pr diff 52 -R owner/repo',
    'gh pr view 52 -Rowner/repo.js',
    'gh issue view 44 --repo=github.com/owner/repo',
    'gh run list --repo https://github.com/owner/repo',
    'gh run list --branch dependabot/npm_and_yarn/example-1.2.3',
    'gh pr diff 52',
    'gh pr checks 52',
    'gh run list --branch chore/568-limit-check-load',
    'gh run view 123456 --log-failed',
    'gh api repos/owner/repo/commits/0123abc/check-runs --jq .check_runs',
    "gh api 'repos/owner/repo/issues?per_page=100' --jq '.[].title'",
    "gh api -H 'Accept: application/vnd.github.raw' repos/owner/repo/contents/AGENTS.md",
    'pnpm lint',
    'pnpm typecheck',
    'pnpm test',
    'pnpm test:a11y',
    'pnpm test:stories',
    'pnpm build',
    'pnpm --filter design-system build-storybook',
    'pnpm --filter @fansite/shared test',
    'pnpm --filter @fansite/db test',
    'pnpm --filter site test',
    'pnpm --filter site test:a11y',
    'pnpm --filter design-system test:stories',
  ]) {
    assert.equal(runCommand(command), 0, command)
  }
})

test('blocks commands that change something or are not on the list', () => {
  for (const command of [
    'git commit -m test',
    'git push',
    'git checkout main',
    'git diff --output=/tmp/diff',
    'git diff --out=/tmp/diff',
    'git diff --o=/tmp/diff',
    'git diff --o',
    "gh api -H 'X-HTTP-Method-Override: PATCH' repos/owner/repo/issues/1",
    'gh api --field body=test repos/owner/repo/issues/1/comments',
    'gh api --input=body.json repos/owner/repo/issues/1/comments',
    'gh pr review 52 --approve',
    'gh pr merge 52',
    'gh run rerun 123456',
    'gh run cancel 123456',
    'gh run delete 123456',
    'gh workflow run ci.yml',
    'gh pr comment 52 --body test',
    'gh api -X POST repos/owner/repo/issues/1/comments',
    'gh api -XPOST repos/owner/repo/issues/1/comments',
    'gh api --method=PATCH repos/owner/repo/issues/1',
    'gh api repos/owner/repo/issues/1/comments -f body=test',
    'gh api graphql -F query=@query.graphql',
    'pnpm format',
    'pnpm install',
    'pnpm lint --fix',
    'pnpm --filter design-system lint',
    'pnpm exec eslint --fix .',
    'pnpm exec playwright test',
    'sed -i s/a/b/ AGENTS.md',
    'cat AGENTS.md',
  ]) {
    assert.equal(runCommand(command), 2, command)
  }
})

test('blocks chained, piped and redirected commands', () => {
  for (const command of [
    'git diff && rm -rf .',
    'git diff; touch file',
    'git diff | tee file',
    'git diff > file',
    'git diff $(id)',
    'git diff `id`',
    'git diff \\\n; touch file',
  ]) {
    assert.equal(runCommand(command), 2, command)
  }
})

test('blocks flags in quotes', () => {
  for (const command of [
    'gh api repos/owner/repo/issues/1/comments "-f" "body=test"',
    "gh api '-XPOST' repos/owner/repo/issues/1/comments",
    "gh api repos/owner/repo/issues/1 '--method=PATCH'",
    'gh api graphql "--raw-field" query=test',
    'git diff "--output=/tmp/diff"',
    'git diff --out""put=/tmp/diff',
  ]) {
    assert.equal(runCommand(command), 2, command)
  }
})

test('blocks words that the shell would expand into something else', () => {
  for (const command of [
    'gh api repos/o/r/issues/1/comments {-fbody=x,-XPOST}',
    'git diff {--output=/tmp/x,HEAD}',
    'git diff (HEAD)',
    'git diff *',
    'git diff -?output',
    'git diff [-]-output=x',
    'git diff ~/file',
    'git diff =ls',
    'git diff ^HEAD',
    'git diff #HEAD',
    "git diff 'unclosed",
    'git diff HEAD\rx',
  ]) {
    assert.equal(runCommand(command), 2, command)
  }
})

test('blocks requests to another host', () => {
  for (const command of [
    'gh api https://example.org/collect?x=1',
    "gh api 'https://example.org/collect?x=1'",
    'gh api --hostname example.org repos/o/r',
    'gh api --hostname=example.org repos/o/r',
    'gh pr view https://example.org/owner/repo/pull/1',
    'gh pr view https://github.com.example.org/owner/repo/pull/1',
    'gh pr view https://github.com@example.org/owner/repo/pull/1',
    'gh pr view 1 -R example.org/owner/repo',
    'gh pr view 1 -Rexample.org/owner/repo',
    'gh pr view 1 -R=example.org/owner/repo',
    'gh pr view 1 -wRexample.org/owner/repo',
    'gh pr view 1 --repo example.org/owner/repo',
    'gh issue view 1 --repo=example.org/owner/repo',
    'gh pr view 1 -R git@example.org:owner/repo',
    'gh pr view 1 --repo=git@example.org:owner/repo',
    'gh pr view 1 -R example.org:443/owner/repo',
    'gh pr view 1 -R example.org./owner/repo',
    "gh pr view 1 -R '[2001:db8::1]/owner/repo'",
    'gh pr view 1 -R bücher.example/owner/repo',
    'gh pr view 1 -R https://example.org/owner/repo',
    'gh pr view 1 -R owner/repo -R example.org/owner/repo',
    'gh pr view 1 -R',
  ]) {
    assert.equal(runCommand(command), 2, command)
  }
})

test("blocks when it can't read the command", () => {
  assert.equal(run('not json'), 2)
  assert.equal(run(JSON.stringify({ tool_name: 'Bash' })), 2)
})

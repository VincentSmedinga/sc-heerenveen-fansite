// Keeps the reviewer subagent read-only. A subagent's tools field can't narrow Bash to certain
// commands, so this PreToolUse hook blocks every command that isn't allowed below. Allowed
// commands still go through the normal permission settings.
import { readFileSync } from 'node:fs'

// The checks, as the package scripts define them, without extra arguments. pnpm test:a11y runs
// Playwright with axe on the pages, and pnpm test:stories runs Vitest with axe on every story.
// These match the command as typed, so quotes don't pass.
const checks = [
  /^pnpm (build|lint|test|test:[\w:-]+|typecheck)$/,
  /^pnpm --filter [\w@/.-]+ (build|build-storybook|test|test:[\w:-]+|typecheck)$/,
]

// A hook that fails with any exit code other than 2 lets the command through.
const block = (reason) => {
  process.stderr.write(`${reason} The reviewer only reads; .claude/agents/reviewer.md lists what it may run.\n`)
  process.exit(2)
}

// The words as the shell passes them on: quotes removed. Null when the shell would expand a
// word into something else, such as {-X,POST} or a file name that looks like a flag.
function words(command) {
  const result = []
  let word = null
  let quote = ''
  for (const char of command) {
    if (quote) {
      if (char === quote) quote = ''
      else word += char
    } else if (char === '"' || char === "'") {
      quote = char
      word ??= ''
    } else if (char === ' ' || char === '\t') {
      if (word !== null) result.push(word)
      word = null
    } else if ('{}()[]*?'.includes(char) || (word === null && '~=^#'.includes(char))) {
      return null
    } else {
      word = (word ?? '') + char
    }
  }
  if (quote) return null
  if (word !== null) result.push(word)
  return result
}

// git accepts abbreviations of --output, which writes a file.
const gitReads = ([sub, ...args]) =>
  ['diff', 'log', 'show', 'status'].includes(sub) && !args.some((arg) => /^--o(u|=|$)/.test(arg))

// Another host would receive whatever the reviewer puts in the address. gh takes a host from a
// URL and from the repository of -R or --repo, which it accepts in many spellings. So a
// repository is only owner/name, and a URL or a longer name only one on github.com.
const repository = /^((https:\/\/)?github\.com\/)?[\w-]+\/[\w.-]+$/

// The value of -R or --repo, also run together as -wRowner/name; undefined for other words, and
// empty when the value is the next word.
const repositoryValue = (arg) => arg.match(/^(?:--repo(?:=|$)|-[a-zA-Z]*?R=?)(.*)$/)?.[1]

const otherHost = (arg, index, args) => {
  const attached = repositoryValue(arg)
  if (attached !== undefined) {
    const value = attached || args[index + 1]
    return !repository.test(value ?? '')
  }
  return arg.replace(/^https:\/\/github\.com\//, '').includes('://')
}

// gh api writes when it gets a method, fields or input, also as short flags run together. A
// full URL or --hostname would send the request elsewhere.
const apiWritesOrLeaves = (arg) =>
  /^-[a-zA-Z]*[XfF]/.test(arg) ||
  /^--(method|field|raw-field|input|hostname)(=|$)/.test(arg) ||
  /method-override/i.test(arg) ||
  arg.includes('://')

// Read the issue, the pull request and its checks, and the runs of CI, where the heavy checks
// run.
const ghReads = ([group, ...args]) => {
  if (group === 'api') return !args.some(apiWritesOrLeaves)
  const command = `${group} ${args[0]}`
  const reads = ['issue view', 'pr checks', 'pr diff', 'pr view', 'run list', 'run view']
  return reads.includes(command) && !args.some(otherHost)
}

function check() {
  const input = JSON.parse(readFileSync(0, 'utf8'))
  const command = String(input.tool_input?.command ?? '').trim()

  // One command at a time: no chaining, pipes, redirection, substitution, variables or line
  // continuation.
  if (/[;&|<>`$\\\n\r]/.test(command)) {
    block('Run one command at a time, without ; & | < > ` $ or a backslash.')
  }

  if (checks.some((allowed) => allowed.test(command))) return

  const parts = words(command)
  if (!parts) block('Put { } ( ) [ ] * ? and a leading ~ = ^ # between quotes, and close each quote.')

  const [tool, ...args] = parts
  if (tool === 'git' && gitReads(args)) return
  if (tool === 'gh' && ghReads(args)) return

  block(`Not on the reviewer's list: ${command}.`)
}

try {
  check()
} catch {
  block("Couldn't check the command.")
}

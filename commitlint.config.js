// Conventional Commits, checked in the commit-msg hook and, in CI, on pull request titles: a
// squash merge turns the title into the commit on main, and release-please reads those commits.
export default {
  extends: ['@commitlint/config-conventional'],
  // Dependabot writes "Bump" with a capital after the prefix from .github/dependabot.yml, which
  // subject-case rejects. It has no setting for that, so its titles aren't checked.
  ignores: [(message) => /^(fix|chore)\(deps(-dev)?\): Bump /.test(message)],
}

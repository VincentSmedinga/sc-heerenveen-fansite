// Fixes what it can in the staged files before each commit; CI runs the full checks, including
// the typecheck. The globs don't overlap, so no two tasks write to the same file at once.

// Twice, because for some chains of calls the first pass leaves a form that the second changes,
// and CI checks for the second (#2958).
const prettier = (options = '') => [`prettier --write${options}`, `prettier --write${options}`]

export default {
  '!(*.{css,js,ts,tsx})': prettier(' --ignore-unknown'),
  '*.css': ['stylelint --fix', ...prettier()],
  '*.{js,ts,tsx}': ['eslint --fix --no-warn-ignored', ...prettier()],
}

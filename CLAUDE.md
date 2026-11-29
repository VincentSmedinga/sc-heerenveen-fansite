# CLAUDE.md

The working agreements for every agent are in AGENTS.md and CONTRIBUTING.md, which Claude Code loads through the imports below.
Put project rules there, not here, so all agents share one source.

@AGENTS.md
@CONTRIBUTING.md

## Claude Code

- You are the author of your commits: `.claude/settings.json` makes Claude the author of every commit you make, and the owner stays the committer.
- On GitHub you act through the owner's account, with plain `git` and `gh`.
  This replaces the rule in the `CLAUDE.md` of a folder above that sends pushes and pull requests through a GitHub App.

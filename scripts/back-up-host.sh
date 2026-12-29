#!/usr/bin/env bash
# Makes a dump of the database on the host over SSH, with `backup.mjs` of the version of the
# app that is there now (see docs/back-ups.md). It is the one dump step of the deploys
# (.github/actions/deploy) and of the workflows that change the data on a host. A dump that
# fails, and a host that can't be reached, turn the step red, so nothing after it runs.
#
# It takes SSH_USER, SSH_HOST, DEPLOY_PATH, ENV_FILE (the name of the file with settings in the
# home folder), SSH_KEY (the name of the key file in ~/.ssh) and BEFORE (what the dump comes
# before, for the summary) from the environment. Only the deploys set SKIP_WITHOUT_VERSION to
# `true`: the first deploy finds no version of the site on the host and has nothing to lose.
#
# The remote command always succeeds and says how the dump went in its last line, so only a
# connection that fails is tried again (retry.sh, for RETRY_DEADLINE seconds).
set -euo pipefail

node=/opt/alt/alt-nodejs24/root/usr/bin/node
output=$(mktemp)
trap 'rm -f "$output"' EXIT

app=$(printf '%q' "$DEPLOY_PATH")
folder=$app
[ "${SKIP_WITHOUT_VERSION:-}" = true ] && folder='"$app"'
dump="$node --env-file=\"\$HOME\"/$(printf '%q' "$ENV_FILE") $folder/packages/db/backup.mjs backup
echo \"backup-exit=\$?\""

if [ "${SKIP_WITHOUT_VERSION:-}" = true ]; then
  # Every deploy puts both there. A version with only one of them is still a version.
  # A swap that broke off (release-swap.sh) can leave no version at the path of the app, with
  # the one that ran beside it. That one then makes the dump.
  previous=$(printf '%q' "$DEPLOY_PATH.previous")
  remote="app=$app
if [ ! -e \"\$app\"/packages/db/drizzle ] && [ ! -e \"\$app\"/packages/db/backup.mjs ]; then
app=$previous
fi
if [ ! -e \"\$app\"/packages/db/drizzle ] && [ ! -e \"\$app\"/packages/db/backup.mjs ]; then
echo 'backup-exit=no-version'
else
$dump
fi"
else
  remote=$dump
fi

connected=0
bash "$(dirname "$0")/retry.sh" ssh -p 26 -i "$HOME/.ssh/$SSH_KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o ConnectTimeout=30 "$SSH_USER@$SSH_HOST" "$remote" | tee "$output" | { grep --line-buffered -v '^backup-exit=' || true; } ||
  connected=$?

result=$(tail -n 1 "$output")

if [ "$connected" -eq 0 ] && [ "$result" = 'backup-exit=no-version' ]; then
  message='There is no version of the site on the host yet, so there is nothing to back up.'
  echo "::notice title=No back-up::$message"
  printf '### No back-up before the %s\n%s\n' "$BEFORE" "$message" >>"$GITHUB_STEP_SUMMARY"
  exit 0
fi

if [ "$connected" -eq 0 ] && [ "$result" = 'backup-exit=0' ]; then
  {
    echo "### Back-up before the $BEFORE"
    echo '```text'
    grep -Ev '^(backup-exit=|::)' "$output" || true
    echo '```'
  } >>"$GITHUB_STEP_SUMMARY"
  exit 0
fi

echo "::error title=No back-up::The database on the host could not be backed up, so the $BEFORE does not happen."
exit 1

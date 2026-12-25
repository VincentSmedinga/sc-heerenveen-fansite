#!/usr/bin/env bash
# Runs a command that puts something on the host, again and again until it works or 15 minutes
# have passed since the first attempt, with 30 seconds between attempts, because the runner of
# a deploy sometimes can't reach the host for about five minutes (#2263, #2287). The deploy
# steps of acceptance and production (.github/actions/deploy) and storybook.yml use it as
# `bash scripts/retry.sh <command> [argument ...]`, only for a command that can run twice
# without harm. The log names each failed attempt and never the command: its arguments hold
# secrets, and the log is public. Only the tests set RETRY_PAUSE and RETRY_DEADLINE (in
# seconds).
pause=${RETRY_PAUSE:-30}
deadline=${RETRY_DEADLINE:-900}
start=$(date +%s)
attempt=1

while true; do
  "$@" && exit 0
  status=$?
  left=$((deadline - ($(date +%s) - start)))
  # Another attempt must start before the deadline, so it needs the pause to fit in the time left.
  if ((left <= pause)); then
    echo "::error title=Attempts used up::Attempt $attempt failed with exit code $status, and the $deadline seconds are over."
    exit "$status"
  fi
  echo "::warning title=Attempt failed::Attempt $attempt failed with exit code $status. Trying again in $pause seconds; $left seconds left."
  sleep "$pause"
  attempt=$((attempt + 1))
done

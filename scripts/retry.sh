#!/usr/bin/env bash
# Runs a command that puts something on the host, at most three times with 60 seconds between,
# because the runner of a deploy sometimes can't reach the host (#2263). acceptance.yml and
# storybook.yml use it as `bash scripts/retry.sh <command> [argument ...]`, only for a command
# that can run twice without harm. The log names each failed attempt and never the command: its
# arguments hold secrets, and the log is public.
attempts=3

for ((attempt = 1; attempt <= attempts; attempt++)); do
  "$@" && exit 0
  status=$?
  if ((attempt < attempts)); then
    echo "::warning title=Attempt failed::Attempt $attempt of $attempts failed with exit code $status. Trying again in 60 seconds."
    sleep 60
  else
    echo "::error title=Attempts used up::Attempt $attempt of $attempts failed with exit code $status."
  fi
done

exit "$status"

#!/usr/bin/env bash
# Asks over SSH whether the importer on the host can mail an alert (#1981): it runs
# `import.mjs --check-mail` with the file with settings that the cron job of the environment
# reads. The deploys run it (.github/actions/deploy) after the new version is in place. It takes
# SSH_USER, SSH_HOST, DEPLOY_PATH, ENV_FILE (the name of that file in the home folder) and
# GUIDE from the environment, and the key that the deploy put in ~/.ssh.
#
# The log is public. Of what the host answers it shows only the lines of the check itself, which
# hold no value of a setting, and lines that start with `::`. The shell on the host writes its
# errors nowhere; what ssh says about the connection shows, as in the other steps of the deploy.
# A connection that fails is tried again (retry.sh). A check
# that fails is not: the remote command then still succeeds, and says so in its last line.
set -euo pipefail

# Shorter than the 15 minutes of the steps that copy, so the job stays within its time limit.
export RETRY_DEADLINE="${RETRY_DEADLINE:-300}"

node=/opt/alt/alt-nodejs24/root/usr/bin/node
log=$(mktemp)
trap 'rm -f "$log"' EXIT

remote="exec 2>/dev/null
file=\"\$HOME\"/$(printf '%q' "$ENV_FILE")
if [ ! -f \"\$file\" ]; then
  echo 'Mail check: the file with settings ~/$(printf '%q' "$ENV_FILE") is not there.'
  echo 'check-mail-exit=1'
else
  $node --env-file=\"\$file\" $(printf '%q' "$DEPLOY_PATH")/apps/importer/import.mjs --check-mail 2>&1
  echo \"check-mail-exit=\$?\"
fi"

connected=0
bash "$(dirname "$0")/retry.sh" ssh -p 26 -i "$HOME/.ssh/deploy_key" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o ConnectTimeout=30 "$SSH_USER@$SSH_HOST" "$remote" >"$log" || connected=$?

# The warnings of retry.sh and the lines of the check.
grep -E '^(Mail check: |::)' "$log" || true

if [ "$connected" -eq 0 ] && grep -qx 'check-mail-exit=0' "$log"; then
  exit 0
fi

if [ "$connected" -ne 0 ]; then
  reason="The host could not be asked, so nobody knows whether the importer can mail."
else
  # The lines of the check, for the message in the run: %0A is a new line there.
  reason=$(sed -n 's/^Mail check: //p' "$log" | sed 's/%/%25/g' | awk 'NR > 1 { printf "%%0A" } { printf "%s", $0 }')
  reason=${reason:-The check itself did not run on the host.}
fi

echo "::error title=The importer can't mail::${reason}%0AThe new version stays. See ${GUIDE}."
exit 1

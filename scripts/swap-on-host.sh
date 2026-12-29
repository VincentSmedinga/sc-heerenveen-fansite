#!/usr/bin/env bash
# Runs scripts/release-swap.sh on the host, as one SSH command: it swaps the folder of the new
# version with the folder of the app and restarts the app (#2850). The deploys run it
# (.github/actions/deploy) after the copy. It takes SSH_USER, SSH_HOST, DEPLOY_PATH and
# RELEASE from the environment, and the key that the deploy put in ~/.ssh.
#
# The log is public. Of what the host answers it shows only the lines of the swap itself, which
# hold no path, and lines that start with `::`. The shell on the host writes its errors
# nowhere. A connection that fails is tried again (retry.sh): the script on the host may run
# twice. A swap that the host itself refuses is not tried again: the remote command then still
# succeeds, and says so in its last line.
set -euo pipefail

: "${SSH_USER:?}" "${SSH_HOST:?}" "${DEPLOY_PATH:?}" "${RELEASE:?}"

log=$(mktemp)
trap 'rm -f "$log"' EXIT

# The script goes along in the command, in a subshell, so its `exit` doesn't end the command.
remote="exec 2>/dev/null
set -- $(printf '%q' "$DEPLOY_PATH") $(printf '%q' "$RELEASE")
(
$(cat "$(dirname "$0")/release-swap.sh")
)
echo \"swap-exit=\$?\""

connected=0
bash "$(dirname "$0")/retry.sh" ssh -p 26 -i "$HOME/.ssh/deploy_key" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o ConnectTimeout=30 "$SSH_USER@$SSH_HOST" "$remote" >"$log" || connected=$?

# The warnings of retry.sh and the lines of the swap.
grep -E '^(Swap: |::)' "$log" || true

if [ "$connected" -eq 0 ] && grep -qx 'swap-exit=0' "$log"; then
  exit 0
fi

echo "::error title=Not swapped::The new version is not in place, or the app did not restart. See docs/acceptatieomgeving.md."
exit 1

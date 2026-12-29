# Puts the new version of the app in place on the host, and restarts the app (#2850). The deploy
# copies the build to `<folder of the app>.new`, and this script swaps the folders: the new one
# gets the path of the app, and the version that ran becomes `<folder of the app>.previous`,
# for going back. It removes the previous version of the deploy before, so there are never more
# than three versions on the host.
#
#   sh release-swap.sh [--dry-run] <folder of the app> <release>
#
# <release> is the content of the file `.release` that the deploy puts in the new folder after
# the copy succeeded, so a folder without it is not complete. With --dry-run it prints the
# commands and changes nothing.
#
# scripts/swap-on-host.sh sends this file to the host as one SSH command, so it must stay
# plain POSIX sh. It may run twice, also after it broke off halfway: a run after a swap only
# restarts, and a run after a broken swap finishes it. It only ever removes or renames the
# folder of the app and the folders it makes beside it. It prints no path: the log of the
# deploy is public. Only the tests set SWAP_LOCK_WAIT (in seconds).
dry=0

if [ "${1:-}" = --dry-run ]; then
  dry=1
  shift
fi

app=${1:-}
release=${2:-}

say() {
  echo "Swap: $*"
}

stop() {
  say "$*"
  exit 1
}

run() {
  if [ "$dry" = 1 ]; then
    echo "would run: $*"
  else
    "$@"
  fi
}

# Everything below removes and renames by this path, so a path that is empty or odd stops here.
case $app in
  /*/domains/*/*) ;;
  *) stop 'The folder of the app is not a full path below a domain. Nothing was changed.' ;;
esac

case $app/ in
  *//* | */./* | */../*) stop 'The folder of the app has a slash too many or a dot in its path. Nothing was changed.' ;;
esac

case $release in
  '' | *[!A-Za-z0-9-]*) stop 'There is no release to put in place. Nothing was changed.' ;;
esac

new=$app.new
previous=$app.previous

if [ -L "$app" ] || [ -L "$new" ] || [ -L "$previous" ]; then
  stop 'One of the folders is a symbolic link. Nothing was changed.'
fi

has_version() {
  [ -f "$1/apps/site/server.js" ]
}

is_release() {
  [ -f "$1/.release" ] && [ "$(cat "$1/.release")" = "$release" ]
}

# The host starts the app again when tmp/restart.txt changes.
restart() {
  run mkdir -p "$app/tmp" && run touch "$app/tmp/restart.txt" || stop 'The app could not be restarted.'
}

# A connection that drops must not stop the script between two renames.
trap '' HUP INT TERM PIPE

# After a dropped connection the script runs on, while the deploy starts it again. The second
# one waits for the first. A lock of more than 15 minutes is of a script that was killed.
lock=$app.lock
if [ "$dry" = 0 ]; then
  waited=0
  until mkdir "$lock"; do
    if [ -n "$(find "$lock" -maxdepth 0 -mmin +15)" ]; then
      rmdir "$lock"
    fi

    [ "$waited" -lt "${SWAP_LOCK_WAIT:-300}" ] || stop 'Another swap is still running. Run the deploy again.'
    sleep 1
    waited=$((waited + 1))
  done
  trap 'rmdir "$lock"' EXIT
fi

if is_release "$app"; then
  restart
  say 'The new version was already in place. Restarted the app.'
  exit 0
fi

if ! is_release "$new" || ! has_version "$new"; then
  stop 'The new version is not complete on the host. The app was not changed.'
fi

# After a swap that broke off between the two renames, the app's own files are in `previous`.
source=$app
[ -d "$app" ] || source=$previous

# What the host and the owner put beside the build goes along. A hard link, so the lines that
# the old process still writes to the log end up in the new folder too. The old folder keeps
# its files, so breaking off here loses nothing.
for file in stderr.log .htaccess; do
  if [ -f "$source/$file" ]; then
    run rm -f "$new/$file"
    run ln "$source/$file" "$new/$file" || run cp -p "$source/$file" "$new/$file" ||
      stop "Could not take $file along. The app was not changed."
  fi
done

if [ -d "$source/tmp" ]; then
  run rm -rf "$new/tmp"
  run cp -Rp "$source/tmp" "$new/tmp" || say 'Warning: not everything in tmp/ could be copied.'
fi

if [ -d "$app" ]; then
  if has_version "$app" || [ ! -d "$previous" ]; then
    run rm -rf "$previous" || stop 'Could not remove the previous version. The app was not changed.'
    run mv "$app" "$previous" || stop 'Could not move the app aside. The app was not changed.'
  else
    # A folder without a version, such as one that was made again after a broken swap, must
    # not take the place of the version that can still be put back.
    run rm -rf "$app" || stop 'Could not remove the folder of the app, which holds no version.'
  fi
fi

# `mv` would put the new folder inside a folder that something made again in the meantime.
if [ "$dry" = 0 ] && [ -e "$app" ]; then
  rmdir "$app" || stop 'Something made the folder of the app again. Run the deploy again.'
fi

if ! run mv "$new" "$app"; then
  if [ ! -e "$app" ] && [ -d "$previous" ] && run mv "$previous" "$app"; then
    restart
    stop 'Could not move the new version in place. Put the previous version back.'
  fi

  stop 'Could not move the new version in place. Run the deploy again.'
fi

restart
say 'The new version is in place. Restarted the app.'

#!/usr/bin/env bash
# Installs the system packages that the browsers of Playwright need, on a runner of GitHub.
# Takes the names of the browsers, since those of WebKit alone are most of the 140 MB.
# Usually takes under a minute, but a slow mirror once took 17. So each of two tries has a limit,
# and the second one asks another mirror. What the first one has downloaded is kept.
set -u
LIMIT=240
MIRRORS=/etc/apt/apt-mirrors.txt
browsers=("${@:?Name the browsers}")
node=$(command -v node)

# Gives up on a mirror that does not answer, and asks again, before the limit is needed.
printf 'Acquire::Retries "3";\nAcquire::http::Timeout "20";\nAcquire::https::Timeout "20";\n' |
  sudo tee /etc/apt/apt.conf.d/99-slow-mirrors > /dev/null

# The package manager may still be ending when the one who started it is gone, and holds its lock until
# then: a second try next to it would fail at once.
is_installing() { pgrep -x 'apt|apt-get|dpkg' > /dev/null; }
wait_until_stopped() {
  for _ in $(seq "$1"); do
    is_installing || return 0
    sleep 1
  done
  return 1
}

for try in 1 2; do
  # As root from here, so that the limit also stops the package manager, which would keep its lock.
  sudo timeout --kill-after=10 "$LIMIT" \
    "$node" node_modules/@playwright/test/cli.js install-deps "${browsers[@]}" && exit 0
  echo "::warning::Try $try to install the system packages failed or took over $LIMIT seconds"
  if ! wait_until_stopped 60; then
    sudo pkill -KILL -x 'apt|apt-get|dpkg'
    wait_until_stopped 10
  fi
  # The mirror of the host of the runners comes first in the list. The others are of Ubuntu itself.
  if grep -qs '//archive\.ubuntu\.com' "$MIRRORS"; then sudo sed -i '/azure\./d' "$MIRRORS"; fi
  # A stopped installation may have left packages half set up.
  sudo timeout --kill-after=10 60 dpkg --configure -a
done
exit 1

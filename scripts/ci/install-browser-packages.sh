#!/usr/bin/env bash
# Installs the system packages that the browsers of Playwright need, on a runner of GitHub.
# Usually takes under a minute, but a slow mirror once took 17. So each of two tries has a limit.
set -u
LIMIT=240
node=$(command -v node)

# Gives up on a mirror that does not answer, and asks again, before the limit is needed.
printf 'Acquire::Retries "3";\nAcquire::http::Timeout "20";\nAcquire::https::Timeout "20";\n' |
  sudo tee /etc/apt/apt.conf.d/99-slow-mirrors > /dev/null

for try in 1 2; do
  # As root from here, so that the limit also stops the package manager, which would keep its lock.
  sudo timeout --kill-after=10 "$LIMIT" \
    "$node" node_modules/@playwright/test/cli.js install-deps chromium firefox webkit && exit 0
  echo "::warning::Try $try to install the system packages failed or took over $LIMIT seconds"
  # A stopped installation may have left packages half set up.
  sudo timeout --kill-after=10 60 dpkg --configure -a
done
exit 1

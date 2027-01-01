#!/bin/bash
# For lanes that change one tool: joins what the others have into this lane, tests it, and only then moves the branch
# on which they meet. So they meet with each part that works, and not at the end of the session.
#   bash join.sh <lane> <branch>
# The file joins/<branch> says who meets there, in its first line, and how it is tested, in the second:
#   a b c d
#   pnpm lint && pnpm test && pnpm typecheck && pnpm build && pnpm exec playwright test --project=chromium --project=mobile e2e/edit-pdf
# Name all unit tests and not those of some folders: a test of the texts was red through three joins of S46, unseen.
# One lane at a time. The branch moves forward only, and only to a commit whose tests were green here.
S="$(cd "$(dirname "$0")" && pwd)"; lane=$1; branch=$2
. "$S/session.env"; . "$S/places.sh"
[ -f "$S/joins/$branch" ] || { echo "join.sh: there is no file joins/$branch"; exit 2; }
{ read -r lanes; read -r check; } < "$S/joins/$branch"
[[ " $lanes " == *" $lane "* ]] || { echo "join.sh: only for $lanes"; exit 2; }
[ -n "$check" ] || { echo "join.sh: joins/$branch names no tests"; exit 2; }
cd "$WORKTREES/$lane" || exit 2
[ -z "$(git status --porcelain)" ] || { echo "join.sh: commit your work first"; git status --short; exit 2; }
turn="$S/joining-$branch"
until take "$turn" "$lane $(date +%H:%M:%S)"; do free_if_gone "$turn"; sleep "${GATE_LOOK:-5}"; done
trap 'give_back "$turn"' EXIT; trap 'exit 130' INT TERM
old=$(git rev-parse --verify --quiet "refs/heads/$branch") || { echo "join.sh: there is no branch $branch"; exit 2; }
if ! git merge --no-edit "$branch"; then
  echo "join.sh: conflicts. Solve them, commit the merge, and run join.sh again. Keep what both lanes meant."; exit 1
fi
head=$(git rev-parse HEAD)
if [ "$head" = "$old" ]; then echo "join.sh: nothing new"; exit 0; fi
log="$S/tmp-$lane/join.log"
E2E_WORKERS=${E2E_WORKERS:-2} bash "$S/run.sh" "$lane" -c "$check" > "$log" 2>&1
code=$?
grep -E "Tests |passed|failed|flaky|✘|error|Error|FAIL" "$log" | tail -40
if [ $code != 0 ]; then echo "join.sh: red (exit $code), $branch stays where it was. All of it: $log"; exit $code; fi
# What was tested is the commit, so nothing may have changed meanwhile.
if [ "$(git rev-parse HEAD)" != "$head" ] || [ -n "$(git status --porcelain)" ]; then
  echo "join.sh: the files changed during the tests, so they say nothing. Run it again."; exit 1
fi
git update-ref "refs/heads/$branch" "$head" "$old" && echo "$(date +%H:%M:%S) $lane $branch $head" | tee -a "$S/joined.log"

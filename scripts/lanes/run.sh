#!/bin/bash
# The one way for a lane to run a command of the repository. It goes to the lane's worktree, sets its ports, and waits
# for a place: three for heavy work (builds, browsers, whole suites, runs over many files), four for the rest.
#   bash run.sh <lane> <command and its arguments>
#   bash run.sh <lane> -c "<several commands>"
#   bash run.sh <lane> --heavy <command>   for a script of your own that builds, or opens browsers
# The output also goes into tmp-<lane>/logs. The last line names the exit code, and the exit code is that of the command.
S="$(cd "$(dirname "$0")" && pwd)"; lane=$1; shift
. "$S/session.env"; . "$S/places.sh"
n=0; at=0
for one in $LANES; do at=$((at+100)); [ "$one" = "$lane" ] && n=$at; done
[ $n = 0 ] && { echo "run.sh: which lane? One of: $LANES"; exit 2; }
cd "$WORKTREES/$lane" || exit 2
export E2E_PORTS=$n SHELL_ORIGIN=http://localhost:$((4321+n)) TOOL_ORIGIN=http://localhost:$((4322+n))
export E2E_WORKERS=${E2E_WORKERS:-1} PDF_TOOLS_FILES=${PDF_TOOLS_FILES:-$FILES}
kind=light; places=4; is_heavy=""
[ "$1" = "--heavy" ] && { is_heavy=1; shift; }
all="$*"
if [[ -n "$is_heavy" || "$all" =~ playwright|test:e2e|build|bench|public-files|scripts/word|spikes|test:sizes|typecheck|"pnpm test"|"pnpm lint"|"vitest run"$|heavy ]]; then
  kind=heavy; places=3
fi
mkdir -p "$S/$kind" "$S/tmp-$lane/logs"
log="$S/tmp-$lane/logs/$(date +%H%M%S)-$$.log"; mine=""
# A command that runs inside of another one has its place already.
if [ -z "$GATE_HELD" ]; then
  trap '[ -n "$mine" ] && give_back "$mine"' EXIT
  trap 'exit 130' INT TERM
  while [ -z "$mine" ]; do
    # The main session waits for all places, or has them: see quiet.sh.
    if [ -d "$S/wanted-by-main" ]; then free_if_gone "$S/wanted-by-main"; sleep "${GATE_LOOK:-2}"; continue; fi
    for i in $(seq $places); do
      if take "$S/$kind/$i" "$lane $(date +%H:%M:%S) ${all:0:200}"; then mine="$S/$kind/$i"; break; fi
      free_if_gone "$S/$kind/$i"
    done
    [ -z "$mine" ] && sleep "${GATE_LOOK:-2}"
  done
fi
export GATE_HELD=1
echo "\$ $all" > "$log"
if [ "$1" = "-c" ]; then bash -o pipefail -c "$2" 2>&1 | tee -a "$log"; else "$@" 2>&1 | tee -a "$log"; fi
code=${PIPESTATUS[0]}
echo "run.sh: exit $code, all of it in $log" | tee -a "$log"
exit $code

#!/bin/bash
# For the main session: takes every place, then runs a command alone, such as one that measures time.
#   bash quiet.sh <command and its arguments>
S="$(cd "$(dirname "$0")" && pwd)"; . "$S/places.sh"; mine=()
wants="$S/wanted-by-main"
trap 'for d in "${mine[@]}"; do give_back "$d"; done; give_back "$wants"' EXIT
trap 'exit 130' INT TERM
mkdir -p "$S/heavy" "$S/light"
# While this stands, run.sh begins nothing new. Else a lane may take each place as it comes free, before this does.
until take "$wants" main; do free_if_gone "$wants"; sleep "${GATE_LOOK:-1}"; done
# Whichever is free, in any order: a long command in one of them must not keep the others open for new ones.
open=("$S"/heavy/{1,2,3} "$S"/light/{1,2,3,4})
while [ ${#open[@]} -gt 0 ]; do
  left=()
  for d in "${open[@]}"; do
    if take "$d" "main $(date +%H:%M:%S) quiet"; then mine+=("$d"); else free_if_gone "$d"; left+=("$d"); fi
  done
  open=("${left[@]}")
  [ ${#open[@]} -gt 0 ] && sleep "${GATE_LOOK:-1}"
done
export GATE_HELD=1
echo "quiet.sh: alone since $(date +%H:%M:%S)"
"$@"; code=$?
echo "quiet.sh: done at $(date +%H:%M:%S), exit $code"
exit $code

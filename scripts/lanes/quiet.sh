#!/bin/bash
# For the main session: takes every place, then runs a command alone, such as one that measures time.
#   bash quiet.sh <command and its arguments>
S="$(cd "$(dirname "$0")" && pwd)"; . "$S/places.sh"; mine=()
trap 'for d in "${mine[@]}"; do give_back "$d"; done' EXIT
trap 'exit 130' INT TERM
mkdir -p "$S/heavy" "$S/light"
for d in "$S"/heavy/{1,2,3} "$S"/light/{1,2,3,4}; do
  until take "$d" "main $(date +%H:%M:%S) quiet"; do free_if_gone "$d"; sleep "${GATE_LOOK:-1}"; done
  mine+=("$d")
done
export GATE_HELD=1
echo "quiet.sh: alone since $(date +%H:%M:%S)"
"$@"; code=$?
echo "quiet.sh: done at $(date +%H:%M:%S), exit $code"
exit $code

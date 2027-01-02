#!/bin/bash
# Makes the folder that the lanes of a session share, and puts the scripts for it there (docs/TESTING.md, "Lanes").
#   bash scripts/lanes/start.sh <folder> <folder with a worktree for each lane> <lane> [<lane> ...]
# The worktree of the lane "a" is the folder "a" in there. Each lane has ports of its own, by its place in the list.
set -e
here="$(cd "$(dirname "$0")" && pwd)"
folder=$1; worktrees=$2; shift 2
for lane in "$@"; do
  [[ "$lane" =~ ^[a-z][a-z0-9]*$ ]] || { echo "start.sh: a lane is a short name in small letters, not \"$lane\""; exit 2; }
  [ -d "$worktrees/$lane" ] || { echo "start.sh: there is no worktree $worktrees/$lane"; exit 2; }
done
# Node on Windows does not know "/c/...", so the folders are written as Windows says them.
as_windows() { (cd "$1" && { pwd -W 2>/dev/null || pwd; }); }
mkdir -p "$folder/notes" "$folder/joins" "$folder/heavy" "$folder/light"
for lane in "$@"; do mkdir -p "$folder/tmp-$lane/logs"; done
cp "$here/run.sh" "$here/join.sh" "$here/quiet.sh" "$here/places.sh" "$folder/"
{
  echo "WORKTREES=\"$(as_windows "$worktrees")\""
  echo "LANES=\"$*\""
  echo "FILES=\"$(as_windows "$here/../..")\""
} > "$folder/session.env"
echo "start.sh: $# lanes. Every command of a lane: bash $folder/run.sh <lane> <command>"

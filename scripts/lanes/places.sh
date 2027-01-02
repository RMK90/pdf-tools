# The places in which the lanes run their commands, for run.sh and quiet.sh. Each is a folder, since only one can make it.
# Who holds it is in "pid", and what runs there in "what". A place of one who is gone is free again.

# free_if_gone <place>: gives a place back whose holder has ended without doing so, such as one that was killed.
free_if_gone() {
  local guard="$1.guard" pid
  is_gone "$1" || return 0
  # One at a time, and asked again inside: else a place could be taken from one who has just got it.
  if ! mkdir "$guard" 2>/dev/null; then
    [ -n "$(find "$guard" -maxdepth 0 -mmin +1 2>/dev/null)" ] && rmdir "$guard" 2>/dev/null
    return 0
  fi
  if is_gone "$1"; then rm -f "$1/pid" "$1/what"; rmdir "$1" 2>/dev/null; fi
  rmdir "$guard" 2>/dev/null
  return 0
}

is_gone() {
  [ -d "$1" ] || return 1
  local pid; pid=$(cat "$1/pid" 2>/dev/null)
  # Without a number, its holder was ended just between making the place and writing it. A minute is enough to write it.
  if [ -z "$pid" ]; then [ -n "$(find "$1" -maxdepth 0 -mmin +1 2>/dev/null)" ]; return; fi
  kill -0 "$pid" 2>/dev/null && return 1
  # Between the two lines above, its holder may have given it back and another one taken it. Who was killed leaves the number there.
  [ "$(cat "$1/pid" 2>/dev/null)" = "$pid" ]
}

# take <place> <who and what>: says whether this process holds it now.
take() {
  mkdir "$1" 2>/dev/null || return 1
  echo $$ > "$1/pid"; echo "$2" > "$1/what"
}

give_back() { rm -f "$1/pid" "$1/what"; rmdir "$1" 2>/dev/null; }

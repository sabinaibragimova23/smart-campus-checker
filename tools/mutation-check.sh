#!/usr/bin/env bash
# Breaks one operator at a time, runs the suite, restores the file.
# A mutation is "caught" if at least one test fails.
cd "$(dirname "$0")/.."
run() { # file  from  to  label
  cp "$1" "$1.bak"
  sed -i "s/$2/$3/" "$1"
  if grep -q "$3" "$1"; then
    out=$(node --test --test-reporter=spec "tests/*.test.js" 2>&1 | grep -E "^ℹ (pass|fail)" | tr '\n' ' ')
    echo "$4 -> $out"
  else echo "$4 -> pattern not found"; fi
  mv "$1.bak" "$1"
}
run src/domain/availability.js 'a.start < b.end \&\& b.start < a.end' 'a.start <= b.end \&\& b.start <= a.end' "overlap < changed to <= "
run src/domain/availability.js 'end - start > MAX_DURATION' 'end - start >= MAX_DURATION' "duration > changed to >= "
run src/domain/availability.js 'if (start <= now)' 'if (start < now)' "start <= now changed to < "
run src/domain/filter.js 'room.capacity >= attendees' 'room.capacity > attendees' "capacity >= changed to > "
run src/domain/filter.js 'equipment.every(' 'equipment.some(' "equipment every() changed to some()"
run src/domain/availability.js 'if (room.blocked) return' 'if (false) return' "blocked check removed"


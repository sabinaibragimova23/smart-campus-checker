# Smart Campus Room Availability Checker – Assignment #04

Ibragimova Sabina · Software Engineering · AI assistant: Claude (Opus 5.5)

One-page checker for a small fictional catalog of campus rooms. You filter rooms by number of attendees
and equipment, pick a room and check whether a time slot is free. It only checks, nothing is booked or saved.
No login, backend, database or external API. Current time is fixed at 09:00.

## Folders

| Path | What it is |
|---|---|
| `versions/v0-a3-baseline/` | Initial version: the A3 page (one room, B-204), all code in one `main.js` |
| `versions/v1-feature/` | After Task 2: room catalog + filters added, still one `main.js` (not refactored) |
| `index.html`, `style.css`, `src/` | Final version after Task 3 (refactored) |
| `src/data/rooms.js` | Fictional rooms, `NOW`, equipment list (deep-frozen) |
| `src/domain/time.js` | `parseTime`, `formatTime`, `isMinute` |
| `src/domain/availability.js` | `checkAvailability()` = AC1–AC4, `overlaps()` |
| `src/domain/filter.js` | `filterRooms()` = F1–F2, `parseAttendees()` |
| `src/ui/` | `app.js` (state + events), `render.js` (DOM), `messages.js` (texts) |
| `tests/` | 41 tests (node:test + jsdom) |
| `tools/` | version runner, behaviour comparison, duplication counter, mutation check |
| `evidence/` | raw output of every run used in the report |
| `docs/` | before/after diagrams |

## Optional "Mock explanation"

After a check, an **Explain availability** button appears. It calls a local mock
adapter (`src/domain/explain.js`) that turns the already-decided result into a
short "Mock explanation: ..." sentence. No API, no keys, no login. It never
changes the Available/Unavailable status or the bookings.

## Setup

Needs Node.js 20 or newer (tested on v22.23.4 and on my laptop with v24.13.1).

```bash
npm install
```

## Run

```bash
npm run dev          # final version, open the URL Vite prints (e.g. http://localhost:5173)
```

v0 and v1 are plain scripts, so `versions/v0-a3-baseline/index.html` and `versions/v1-feature/index.html`
can be opened directly in the browser. The final version uses ES modules, so it needs a server
(`npm run dev`, or `python -m http.server` in this folder).

## Test

```bash
npm test             # all 41 tests on the final version
npm run test:v0      # the 14 UI tests on the A3 baseline (expected: 7 pass, 7 fail – F1–F5 don't exist yet)
npm run test:v1      # the 14 UI tests on v1
npm run test:final   # the 14 UI tests on final
node tools/compare-behaviour.js   # v1 vs final on 107 scenarios, prints every difference
node tools/compare-baseline.js    # v0 vs final for room B-204 on 18 scenarios
node tools/measure.js             # duplicated-logic counts and file sizes per version
bash tools/mutation-check.sh      # breaks 6 operators one by one, tests must fail (Linux/macOS/Git Bash)
```

## Fictional rooms

| ID | Name | Seats | Equipment | Blocked | Bookings |
|---|---|---|---|---|---|
| B-204 | Room B-204 (the A3 room) | 30 | Projector, Whiteboard | no | 10:00–11:00 |
| A101 | Lecture Hall A101 | 40 | Projector, Whiteboard | no | 13:00–14:00 |
| B202 | Seminar Room B202 | 25 | Whiteboard | **yes** | – |
| C303 | Computer Lab C303 | 30 | Projector, Computers | no | 12:00–14:00 |
| D104 | Meeting Room D104 | 8 | Whiteboard, Video call | no | 09:30–10:30, 15:00–16:00 |


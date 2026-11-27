# Project memory

## Product intent & audience

- Room availability checker for a "Smart Campus" scenario. Audience appears to be agents/developers following AGENTS.md rather than end users.
- Fictional, local-only project: no real data, no login, no database, no external APIs, no deployments.

## Brand personality & voice

- Agent-facing docs use terse, constraint-driven technical prose (bullets, tables, short sentences).
- Minimal, directive tone; instructions written as rules ("Keep AC1–AC6 working", "No more than 2 patterns").

## Visual design & UX direction

- Interactive client UI with responsive feedback states (per AGENTS.md).
- Input form now has start time + duration-in-minutes (no end-time field). End time is computed automatically (end = start + duration).
- Duration validation: 1–120 minutes; entering 0 or >120 shows a clear invalid-input message, same pattern as past-start-time validation.
- Explain button works off the computed slot.
- Feature set F1–F5 (room filtering, equipment matching, room switching) implies a multi-room selection UI.

## Decisions, constraints & rationale

- Canonical constraints: fictional rooms; no login/database; preserve AC1–AC6; no secrets; no external deployments; run tests before proposing acceptance.
- AGENTS.md vs README conflict resolved: five rooms (B-204, A101, B202, C303, D104) is correct; AGENTS.md "one room" wording was stale.
- AGENTS.md patch was approved and applied: fixes room count, adds missing constraints, ties tests to acceptance, adds comparison tools.
- Duration-in-minutes refactor applied and approved: replaced end-time field with duration field; all 65 tests pass on final version.
- State field renamed: `endText` → `durationText`; `selectRoom` updated accordingly.
- Explain regression test DOM updated: `#end` → `#duration`.
- Booking rules and room data untouched by duration refactor.
- README verification toolkit: `npm test`, `tools/compare-behaviour.js`, `tools/compare-baseline.js`, `tools/measure.js`, `tools/mutation-check.sh`.

## Open questions & assumptions

- v0/v1 baseline comparison tests (`APP_VERSION=v0`/`v1`) no longer pass because older versions use end-time field; main `npm test` gate (final version) is green. Whether to update or retire baseline comparisons is unresolved.
- AC1–AC6 definitions still not explicitly documented; inferred from tests. Whether to add to AGENTS.md or a separate ARCHITECTURE.md is deferred.
- No `.bolt/prompt` exists; memory seeded from session context only.
## Project
Room availability checker for Smart Campus. A small fictional catalog of rooms, made-up data.

## Constraints
Keep AC1–AC6 and F1–F5 working. No backend, no login, no booking creation.
No secrets, no external deployments.

## Engineering rules
Use pure functions and keep changes small. No more than 2 patterns, each with a reason.
Never modify the booking fixtures (in src/data/rooms.js). The UI must keep giving responsive feedback.

## Forbidden
Don't edit versions/ or evidence/. Don't delete or rename files. Don't add new dependencies. Never merge or deploy.

## Review step
Before editing anything, list the files you will change and show the diff, then wait for approval.

## Verification
Run the existing tests and add focused regression tests. Run tests before proposing acceptance.
Test command: npm test
Additional tools: tools/compare-behaviour.js (v1 vs final), tools/compare-baseline.js (v0 vs final), tools/measure.js (duplication counts), tools/mutation-check.sh (mutation testing).
List the changed files, the reasoning, and the test results.

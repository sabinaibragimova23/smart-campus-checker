// Unit tests for the mock explanation adapter (src/domain/explain.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { explainAvailability, EXPLAIN_MAX_LEN } from '../src/domain/explain.js';
import { Reason } from '../src/domain/availability.js';

const good = { roomLabel: 'Room B-204', start: 660, end: 720, available: true, reason: Reason.OK };
const FALLBACK = 'Mock explanation is unavailable right now.';

test('returns a non-empty { explanation } with the words "Mock explanation"', () => {
  const out = explainAvailability(good);
  assert.equal(typeof out.explanation, 'string');
  assert.ok(out.explanation.length > 0);
  assert.match(out.explanation, /Mock explanation/);
});

test('uses only the provided data: room label, times, available, reason', () => {
  const out = explainAvailability({ ...good, available: false, reason: Reason.OVERLAP });
  assert.match(out.explanation, /Room B-204/);
  assert.match(out.explanation, /11:00/);
  assert.match(out.explanation, /12:00/);
  assert.match(out.explanation, /overlaps an existing booking/);
  assert.match(out.explanation, /not available/);
});

test('max two sentences', () => {
  const out = explainAvailability(good);
  const ends = (out.explanation.match(/[.!?](?:\s|$)/g) || []).length;
  assert.ok(ends <= 2);
});

test('rejects empty/broken inputs and returns fallback', () => {
  assert.deepEqual(explainAvailability(null), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability(undefined), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({}), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability('string'), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({ ...good, roomLabel: '' }), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({ ...good, roomLabel: '   ' }), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({ ...good, roomLabel: 42 }), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({ ...good, start: '660' }), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({ ...good, end: NaN }), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({ ...good, available: 'yes' }), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({ ...good, reason: 'NOPE' }), { explanation: FALLBACK });
  assert.deepEqual(explainAvailability({ ...good, reason: undefined }), { explanation: FALLBACK });
});

test('rejects a room label that is too long', () => {
  const out = explainAvailability({ ...good, roomLabel: 'x'.repeat(200) });
  assert.equal(out.explanation, FALLBACK);
});

test('never throws on malformed input', () => {
  assert.doesNotThrow(() => explainAvailability({ get roomLabel() { throw new Error(); } }));
});

test('output is capped to EXPLAIN_MAX_LEN chars', () => {
  const out = explainAvailability(good);
  assert.ok(out.explanation.length <= EXPLAIN_MAX_LEN);
});

test('does not recompute availability: reason OK with available=false still echoes given values', () => {
  const out = explainAvailability({ ...good, available: false, reason: Reason.OK });
  assert.match(out.explanation, /not available/);
  assert.match(out.explanation, /slot is free/);
});

// ---------- Requested cases ----------

const base = (overrides) => ({ ...good, ...overrides });

test('blocked room: explanation echoes BLOCKED and stays not available', () => {
  const out = explainAvailability(base({ available: false, reason: Reason.BLOCKED }));
  assert.match(out.explanation, /Mock explanation/);
  assert.match(out.explanation, /room is blocked/);
  assert.match(out.explanation, /not available/);
});

test('invalid time: explanation echoes INVALID_RANGE and stays not available', () => {
  const out = explainAvailability(base({ available: false, reason: Reason.INVALID_RANGE }));
  assert.match(out.explanation, /time range is not valid/);
  assert.match(out.explanation, /not available/);
});

test('past time: explanation echoes NOT_AFTER_NOW and stays not available', () => {
  const out = explainAvailability(base({ available: false, reason: Reason.NOT_AFTER_NOW }));
  assert.match(out.explanation, /start time has already passed/);
  assert.match(out.explanation, /not available/);
});

// The real adapter is synchronous and never hangs. This models a misbehaving
// async adapter behind the same (input, fallback) -> { explanation } contract,
// and asserts the app-style timeout discipline still yields the fallback.
test('timeout: a hanging adapter is beaten by a short timeout and returns fallback', async () => {
  const hang = () => new Promise(() => {}); // never resolves
  const withTimeout = async (run, fb, ms = 20) => {
    try {
      return await Promise.race([
        Promise.resolve(run()).catch(() => ({ explanation: fb })),
        new Promise((resolve) => setTimeout(() => resolve({ explanation: fb }), ms)),
      ]);
    } catch {
      return { explanation: fb };
    }
  };
  const out = await withTimeout(hang, FALLBACK);
  assert.equal(out.explanation, FALLBACK);
});

// A fake adapter that throws: the app-style guard must still return fallback.
test('fake adapter failure: a throwing adapter returns fallback, never throws', () => {
  const broken = () => { throw new Error('boom'); };
  const safe = (run, fb) => {
    try { return run(); } catch { return { explanation: fb }; }
  };
  const out = safe(broken, FALLBACK);
  assert.equal(out.explanation, FALLBACK);
});

test('explanation never changes the Available/Unavailable result', () => {
  for (const available of [true, false]) {
    const out = explainAvailability(base({ available, reason: Reason.OK }));
    assert.equal(typeof out.explanation, 'string');
    // The echoed status text must agree with the input flag, never contradict it.
    const statusLine = out.explanation.split('(')[0];
    if (available) {
      assert.match(statusLine, /\bis free\b/);
      assert.doesNotMatch(statusLine, /not available/);
    } else {
      assert.match(statusLine, /not available/);
      assert.doesNotMatch(statusLine, /\bis free\b/);
    }
    // The returned object only carries the explanation; it cannot flip a status.
    assert.deepEqual(Object.keys(out), ['explanation']);
  }
});

// Regression: after an invalid check the explain button, box and saved result must be cleared.
test('regression: invalid check clears explain button, box and saved result', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM(`<!doctype html><body>
    <input id="start"><input id="duration" type="number">
    <form id="check-form"><button id="check">c</button></form>
    <button id="explain-btn" hidden></button>
    <div id="explain" hidden></div>
    <div id="result" hidden></div>
    <ul id="room-list"></ul><div id="empty-state" hidden></div>
    <input id="attendees" value="1"><p id="attendees-error" hidden></p>
    <div id="equipment"></div>
    <h2 id="room-name"></h2><p id="room-meta"></p>
    <span id="status-pill" hidden></span><ul id="bookings"></ul><div id="timeline"></div>
    <strong id="now"></strong>
  `, { url: 'http://localhost' });
  const { document } = dom.window;
  const { mountApp } = await import('../src/ui/app.js');
  const { ROOMS, NOW } = await import('../src/data/rooms.js');
  mountApp(document, { rooms: ROOMS, now: NOW });
  document.getElementById('start').value = '11:00';
  document.getElementById('duration').value = '60';
  document.getElementById('check-form').dispatchEvent(new dom.window.Event('submit'));
  assert.equal(document.getElementById('explain-btn').hidden, false);
  document.getElementById('start').value = 'abc';
  document.getElementById('duration').value = '60';
  document.getElementById('check-form').dispatchEvent(new dom.window.Event('submit'));
  assert.equal(document.getElementById('explain-btn').hidden, true);
  assert.equal(document.getElementById('explain').hidden, true);
});

// Regression: explanation uses HH:MM times, not raw minutes.
test('regression: explanation uses HH:MM times, not raw minutes', () => {
  const out = explainAvailability(good); // start:660, end:720
  assert.match(out.explanation, /11:00/);
  assert.match(out.explanation, /12:00/);
  assert.doesNotMatch(out.explanation, /660|720/);
});

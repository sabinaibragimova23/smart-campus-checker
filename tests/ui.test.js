// UI / integration tests. They drive the real page (index.html + scripts) in jsdom.
// Same file runs on every version: APP_VERSION=v0 | v1 | final (see tools/run-version.js).
// Fixed data: now = 09:00, room B-204 has a booking 10:00-11:00 (same as in A3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './helpers/loadApp.js';

// ---------- AC regression checks (A3 behaviour) ----------

test('UI-AC4 touching 11:00-12:00 next to 10:00-11:00 is Available', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  assert.equal(ui.check('11:00', 60).status, 'available');
});

test('UI-AC4 overlap 10:30-11:30 is Unavailable and names the booking', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  const r = ui.check('10:30', 60);
  assert.equal(r.status, 'unavailable');
  assert.match(r.text, /10:00–11:00/);
});

test('UI-AC2 exactly 120 min is Available, 121 min is Unavailable', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  assert.equal(ui.check('12:00', 120).status, 'available');
  const r = ui.check('12:00', 121);
  assert.equal(r.status, 'invalid');
  assert.match(r.text, /1 to 120/);
});

test('UI-AC1 start equal to current time 09:00 is Unavailable', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  const r = ui.check('09:00', 30);
  assert.equal(r.status, 'unavailable');
  assert.match(r.text, /after the current time/);
});

test('UI-AC3 blocked room is Unavailable even for a free slot', async () => {
  const ui = await loadApp();
  ui.blockRoomForTest();
  const r = ui.check('11:00', 60);
  assert.equal(r.status, 'unavailable');
  assert.match(r.text, /blocked/i);
});

test('UI-AC6 bad input shows a reason instead of a result', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  let r = ui.check('abc', 60);
  assert.equal(r.status, 'invalid');
  assert.match(r.text, /not a valid time/);
  r = ui.check('', 60);
  assert.equal(r.status, 'invalid');
  assert.match(r.text, /start time/i);
});

test('UI-AC5 checking never changes the shown bookings', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  const before = ui.bookings();
  ui.check('11:00', 60);
  ui.check('11:30', 60);
  ui.check('10:30', 60);
  assert.deepEqual(ui.bookings(), before);
  assert.equal(before.length, 1);
});

// ---------- New feature F1-F5 ----------

test('UI-F1 capacity filter: 35 attendees hides B-204 (30), keeps A101 (40); 30 keeps B-204', async () => {
  const ui = await loadApp();
  ui.setAttendees(35);
  assert.ok(!ui.listedRooms().includes('B-204'));
  assert.ok(ui.listedRooms().includes('A101'));
  ui.setAttendees(30);
  assert.ok(ui.listedRooms().includes('B-204'));
});

test('UI-F2 equipment filter: Projector + Computers leaves only C303', async () => {
  const ui = await loadApp();
  ui.toggleEquipment('projector');
  ui.toggleEquipment('computers');
  assert.deepEqual(ui.listedRooms(), ['C303']);
});

test('UI-F3 blocked room is listed with a Blocked tag but never reported Available', async () => {
  const ui = await loadApp();
  assert.ok(ui.listedRooms().includes('B202'));
  assert.match(ui.text('label[data-room-id="B202"]'), /Blocked/);
  ui.selectRoom('B202');
  assert.equal(ui.check('11:00', 60).status, 'unavailable');
});

test('UI-F4 no matching rooms shows an empty state', async () => {
  const ui = await loadApp();
  ui.setAttendees(200);
  assert.deepEqual(ui.listedRooms(), []);
  assert.ok(ui.visible('#empty-state'));
  assert.match(ui.text('#empty-state'), /No rooms match/);
});

test('UI-F4 invalid attendee number shows a field error', async () => {
  const ui = await loadApp();
  ui.setAttendees(0);
  assert.ok(ui.visible('#attendees-error'));
  assert.deepEqual(ui.listedRooms(), []);
});

test('UI-F5 switching room re-checks the same slot with the new room bookings', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  assert.equal(ui.check('10:30', 60).status, 'unavailable'); // B-204 is busy 10:00-11:00
  ui.selectRoom('A101'); // A101 is busy 13:00-14:00 only
  assert.equal(ui.result().status, 'available');
  assert.deepEqual(ui.bookings(), ['13:00 – 14:00 · Calculus I']);
  ui.selectRoom('C303'); // C303 is busy 12:00-14:00
  assert.equal(ui.check('13:00', 30).status, 'unavailable');
  ui.selectRoom('A101');
  assert.equal(ui.result().status, 'unavailable');
});

test('UI-F5 when the selected room is filtered out, the old result is cleared', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  ui.check('11:00', 60);
  ui.setAttendees(35); // B-204 has 30 seats
  assert.equal(ui.result().status, 'hidden');
  const r = ui.check('11:00', 60);
  assert.equal(r.status, 'invalid');
  assert.match(r.text, /Choose a room/);
});

// ---------- Practice 12: duration input ----------

test('UI-P12 duration 0 is Invalid input', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  const r = ui.check('11:00', 0);
  assert.equal(r.status, 'invalid');
  assert.match(r.text, /1 to 120/);
});

test('UI-P12 duration 121 is Invalid input', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  const r = ui.check('11:00', 121);
  assert.equal(r.status, 'invalid');
  assert.match(r.text, /1 to 120/);
});


test('Issue #2: 121 minutes says the duration is too long and keeps bookings', async () => {
  const ui = await loadApp();
  ui.selectRoom('B-204');
  const before = ui.bookings();
  const r = ui.check('11:00', 121);
  assert.equal(r.status, 'invalid');
  assert.match(r.text, /too long/);
  assert.match(r.text, /120 minutes/);
  assert.deepEqual(ui.bookings(), before);
  const zero = ui.check('11:00', 0);
  assert.equal(zero.status, 'invalid');
  assert.doesNotMatch(zero.text, /too long/);
  assert.equal(ui.check('11:00', 120).status, 'available');
});
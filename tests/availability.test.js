// Unit tests for booking rules AC1-AC5 (src/domain/availability.js).
// Base data like in A3: now = 540 (09:00), room has booking 600-660 (10:00-11:00).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAvailability, overlaps, Reason } from '../src/domain/availability.js';
import { ROOMS, findRoom, deepFreeze } from '../src/data/rooms.js';

const NOW = 540;
const room = (overrides = {}) => ({ id: 'X', name: 'Room X', capacity: 30, equipment: [], blocked: false,
  bookings: [{ start: 600, end: 660, title: 'Lecture' }], ...overrides });
const check = (start, end, r = room(), now = NOW) => checkAvailability({ start, end, now, room: r });

test('AC2 boundary: exactly 120 minutes (720-840) is available', () => {
  assert.deepEqual(check(720, 840), { available: true, reason: Reason.OK });
});

test('AC2 boundary: 121 minutes (720-841) is rejected as TOO_LONG', () => {
  const r = check(720, 841);
  assert.equal(r.available, false);
  assert.equal(r.reason, Reason.TOO_LONG);
  assert.equal(r.duration, 121);
});

test('AC4 boundary: touching intervals are allowed on both sides (660-720 and 560-600)', () => {
  assert.equal(check(660, 720).available, true);  // starts when booking ends
  assert.equal(check(560, 600).available, true);  // ends when booking starts
});

test('AC4 boundary: overlapping by 1 minute is rejected (659-720 and 560-601)', () => {
  assert.equal(check(659, 720).reason, Reason.OVERLAP);
  assert.equal(check(560, 601).reason, Reason.OVERLAP);
});

test('AC4 overlap variants: partial, contains, inside', () => {
  for (const [s, e] of [[630, 690], [590, 670], [610, 650]]) {
    const r = check(s, e);
    assert.equal(r.reason, Reason.OVERLAP, `${s}-${e}`);
    assert.deepEqual([r.conflict.start, r.conflict.end], [600, 660]);
  }
});

test('AC4 overlaps() helper treats intervals as half-open', () => {
  assert.equal(overlaps({ start: 600, end: 660 }, { start: 660, end: 720 }), false);
  assert.equal(overlaps({ start: 600, end: 661 }, { start: 660, end: 720 }), true);
});

test('AC3 / F3: a blocked room is never available, even for a free valid slot', () => {
  const r = check(720, 780, room({ blocked: true, bookings: [] }));
  assert.deepEqual(r, { available: false, reason: Reason.BLOCKED });
});

test('AC1: start must be strictly after now (540 rejected, 541 accepted)', () => {
  assert.equal(check(540, 570).reason, Reason.NOT_AFTER_NOW);
  assert.equal(check(541, 600).available, true);
});

test('AC1: day bounds and order (reversed, zero length, 24:00, past 24:00, negative)', () => {
  assert.equal(check(720, 660).reason, Reason.INVALID_RANGE);
  assert.equal(check(700, 700).reason, Reason.INVALID_RANGE);
  assert.equal(check(1380, 1440).available, true);
  assert.equal(check(1400, 1441).reason, Reason.INVALID_RANGE);
  assert.equal(check(-10, 30, room(), 0).reason, Reason.INVALID_RANGE);
});

test('AC1: non-integer minutes are rejected, not crashing (ported from A3 _is_minute)', () => {
  assert.equal(check(660.5, 720).reason, Reason.INVALID_RANGE);
  assert.equal(check('660', '720').reason, Reason.INVALID_RANGE);
  assert.equal(check(true, 60, room(), 0).reason, Reason.INVALID_RANGE);
  assert.equal(check(NaN, 720).reason, Reason.INVALID_RANGE);
});

test('AC4 with several unsorted bookings uses all of them', () => {
  const r = room({ bookings: [{ start: 900, end: 960, title: 'c' }, { start: 600, end: 660, title: 'a' }, { start: 720, end: 750, title: 'b' }] });
  assert.equal(check(780, 900, r).available, true);
  assert.equal(check(930, 1000, r).reason, Reason.OVERLAP);
  assert.equal(check(700, 730, r).reason, Reason.OVERLAP);
});

test('AC5: checking does not change bookings (deep compare + data is frozen)', () => {
  const r = room({ bookings: [{ start: 900, end: 960, title: 'c' }, { start: 600, end: 660, title: 'a' }] });
  const before = structuredClone(r);
  check(630, 690, r);
  check(700, 760, r);
  assert.deepEqual(r, before);
  const b204 = findRoom(ROOMS, 'B-204');
  assert.ok(Object.isFrozen(b204.bookings) && Object.isFrozen(b204.bookings[0]));
  assert.throws(() => { 'use strict'; b204.bookings.push({ start: 0, end: 1 }); }, TypeError);
});

test('Room switching uses the chosen room bookings, not another room (F5 logic)', () => {
  const b204 = findRoom(ROOMS, 'B-204'); // busy 10:00-11:00
  const a101 = findRoom(ROOMS, 'A101');  // busy 13:00-14:00
  assert.equal(check(630, 690, b204).reason, Reason.OVERLAP);
  assert.equal(check(630, 690, a101).available, true);
  assert.equal(check(800, 820, a101).reason, Reason.OVERLAP);
  assert.equal(check(800, 820, b204).available, true);
});

test('AC4: a slot that exactly matches an existing booking is rejected (T12)', () => {
  assert.equal(check(600, 660).reason, Reason.OVERLAP);
});

test('AC4: a valid slot is available when there are no bookings (T14)', () => {
  assert.equal(check(630, 690, room({ bookings: [] })).available, true);
});

test('AC4: a slot between two bookings touching both ends is allowed (T16)', () => {
  const r = room({ bookings: [{ start: 600, end: 660, title: 'a' }, { start: 720, end: 780, title: 'b' }] });
  assert.equal(check(660, 720, r).available, true);
});

test('AC4: a slot between two bookings touching each is allowed (T23)', () => {
  const r = room({ bookings: [{ start: 660, end: 720, title: 'a' }, { start: 780, end: 840, title: 'b' }] });
  assert.equal(check(720, 780, r).available, true);
});

test('deepFreeze also freezes nested arrays', () => {
  const data = deepFreeze({ list: [{ a: 1 }] });
  assert.ok(Object.isFrozen(data.list[0]));
});


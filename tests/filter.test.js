// Unit tests for room filtering F1-F3 (src/domain/filter.js) on the real fictional catalog.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterRooms, matchesRequirements, parseAttendees } from '../src/domain/filter.js';
import { ROOMS } from '../src/data/rooms.js';

const ids = (rooms) => rooms.map((r) => r.id);

test('catalog has at least four rooms with id, name, capacity, equipment, blocked and own bookings', () => {
  assert.ok(ROOMS.length >= 4);
  for (const room of ROOMS) {
    assert.equal(typeof room.id, 'string');
    assert.equal(typeof room.name, 'string');
    assert.ok(Number.isInteger(room.capacity) && room.capacity > 0);
    assert.ok(Array.isArray(room.equipment));
    assert.equal(typeof room.blocked, 'boolean');
    assert.ok(Array.isArray(room.bookings));
  }
  assert.equal(new Set(ids(ROOMS)).size, ROOMS.length, 'ids are unique');
});

test('F1 boundary: exact capacity is enough (30 attendees -> B-204 and C303 with 30 seats stay)', () => {
  const result = ids(filterRooms(ROOMS, { attendees: 30 }));
  assert.ok(result.includes('B-204'));
  assert.ok(result.includes('C303'));
});

test('F1 boundary: one more than capacity is not (31 attendees -> 30-seat rooms removed)', () => {
  const result = ids(filterRooms(ROOMS, { attendees: 31 }));
  assert.deepEqual(result, ['A101']);
});

test('F2: room must have ALL selected items, not just one', () => {
  assert.deepEqual(ids(filterRooms(ROOMS, { attendees: 1, equipment: ['projector', 'computers'] })), ['C303']);
  assert.deepEqual(ids(filterRooms(ROOMS, { attendees: 1, equipment: ['video-call'] })), ['D104']);
  assert.deepEqual(ids(filterRooms(ROOMS, { attendees: 1, equipment: ['computers', 'video-call'] })), []);
});

test('F1 + F2 together, and no equipment selected means no equipment requirement', () => {
  assert.deepEqual(ids(filterRooms(ROOMS, { attendees: 10, equipment: ['whiteboard'] })), ['B-204', 'A101', 'B202']);
  assert.equal(filterRooms(ROOMS, { attendees: 1, equipment: [] }).length, ROOMS.length);
});

test('F3: filtering keeps blocked rooms visible (availability check rejects them separately)', () => {
  const b202 = ROOMS.find((r) => r.id === 'B202');
  assert.equal(b202.blocked, true);
  assert.equal(matchesRequirements(b202, { attendees: 20, equipment: ['whiteboard'] }), true);
});

test('F4: no match returns an empty list (UI shows empty state)', () => {
  assert.deepEqual(filterRooms(ROOMS, { attendees: 200 }), []);
});

test('attendees input: only whole numbers 1..500', () => {
  assert.equal(parseAttendees('12'), 12);
  assert.equal(parseAttendees(' 30 '), 30);
  for (const bad of ['', '0', '-3', '2.5', 'abc', '501', '1e2']) assert.equal(parseAttendees(bad), null, bad);
});

test('filtering does not modify the catalog', () => {
  const before = JSON.stringify(ROOMS);
  filterRooms(ROOMS, { attendees: 25, equipment: ['projector'] });
  assert.equal(JSON.stringify(ROOMS), before);
});


// Unit tests for HH:MM <-> minutes (src/domain/time.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTime, formatTime, formatRange, isMinute } from '../src/domain/time.js';

test('parseTime accepts HH:MM and H:MM, including 24:00', () => {
  assert.equal(parseTime('11:00'), 660);
  assert.equal(parseTime('9:05'), 545);
  assert.equal(parseTime(' 00:00 '), 0);
  assert.equal(parseTime('24:00'), 1440);
});

test('parseTime rejects bad text', () => {
  for (const bad of ['', 'abc', '11', '11:5', '11:60', '24:01', '25:00', '-1:00', '11.00']) {
    assert.equal(parseTime(bad), null, bad);
  }
});

test('formatTime / formatRange are the inverse of parseTime', () => {
  assert.equal(formatTime(545), '09:05');
  assert.equal(formatTime(1440), '24:00');
  assert.equal(formatRange(600, 660), '10:00–11:00');
  for (const m of [0, 59, 60, 661, 1439]) assert.equal(parseTime(formatTime(m)), m);
});

test('isMinute only accepts integers', () => {
  assert.equal(isMinute(660), true);
  for (const bad of [660.5, '660', true, null, undefined, NaN]) assert.equal(isMinute(bad), false, String(bad));
});


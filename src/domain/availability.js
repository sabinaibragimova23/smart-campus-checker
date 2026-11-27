// Booking rules AC1-AC4. Pure functions: no DOM, no global state,
// they only read the room (AC5). The UI turns the result code into text.
import { DAY_START, DAY_END, isMinute } from './time.js';

export const MAX_DURATION = 120; // minutes, exactly 120 is allowed (AC2)

export const Reason = Object.freeze({
  OK: 'OK',
  BLOCKED: 'BLOCKED',             // AC3 / F3
  INVALID_RANGE: 'INVALID_RANGE', // AC1: not integers, outside 00:00-24:00, or end <= start
  NOT_AFTER_NOW: 'NOT_AFTER_NOW', // AC1: start must be strictly after now
  TOO_LONG: 'TOO_LONG',           // AC2
  OVERLAP: 'OVERLAP',             // AC4
});

// Half-open intervals [start, end): touching is not overlapping.
export function overlaps(a, b) {
  return a.start < b.end && b.start < a.end;
}

export function checkAvailability({ start, end, now, room }) {
  if (room.blocked) return { available: false, reason: Reason.BLOCKED };
  if (!isMinute(start) || !isMinute(end) || !(DAY_START <= start && start < end && end <= DAY_END)) {
    return { available: false, reason: Reason.INVALID_RANGE };
  }
  if (start <= now) return { available: false, reason: Reason.NOT_AFTER_NOW };
  if (end - start > MAX_DURATION) return { available: false, reason: Reason.TOO_LONG, duration: end - start };
  const conflict = room.bookings.find((booking) => overlaps({ start, end }, booking));
  if (conflict) return { available: false, reason: Reason.OVERLAP, conflict };
  return { available: true, reason: Reason.OK };
}


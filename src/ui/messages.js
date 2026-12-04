// All user-facing texts in one place (before: copy-pasted inside the submit handler).
import { Reason, MAX_DURATION } from '../domain/availability.js';
import { formatTime, formatRange } from '../domain/time.js';
import { MIN_ATTENDEES, MAX_ATTENDEES } from '../domain/filter.js';

export const INPUT_MESSAGES = {
  noRoom: 'Choose a room from the list first.',
  emptyStart: 'Please enter a start time in HH:MM format.',
  emptyDuration: 'Please enter a duration in minutes (1 to 120).',
  badStart: (text) => `Start time "${text}" is not a valid time. Use HH:MM, for example 11:00.`,
  badDuration: (text) => `Duration "${text}" is not valid. Enter a whole number of minutes from 1 to 120.`,
  tooLongDuration: (text) => `Duration ${text} minutes is too long. The maximum is ${MAX_DURATION} minutes (2 hours), so enter a number from 1 to 120.`,
  badAttendees: `Enter a whole number of attendees from ${MIN_ATTENDEES} to ${MAX_ATTENDEES}.`,
};

export const EXPLAIN_FALLBACK = 'Mock explanation is unavailable right now.';

export function availabilityMessage(result, { room, now, startText, end }) {
  switch (result.reason) {
    case Reason.OK:
      return `${room.name} is free from ${startText} to ${formatTime(end)}.`;
    case Reason.BLOCKED:
      return `${room.name} is blocked, so no time slot can be booked.`;
    case Reason.INVALID_RANGE:
      return 'End time must be later than start time.';
    case Reason.NOT_AFTER_NOW:
      return `Start time must be after the current time (${formatTime(now)}).`;
    case Reason.TOO_LONG:
      return `A booking can be at most ${MAX_DURATION} minutes long (yours is ${result.duration} minutes).`;
    case Reason.INVALID_RANGE:
      return 'The requested slot is not valid.';
    case Reason.OVERLAP:
      return `This time overlaps an existing booking (${formatRange(result.conflict.start, result.conflict.end)}). ` +
        'A booking that starts exactly when another ends is allowed.';
    default:
      return 'Unknown result.';
  }
}


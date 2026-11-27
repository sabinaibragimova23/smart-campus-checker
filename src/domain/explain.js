// Mock "explain availability" adapter. No API, no keys, no real personal data.
// Pure function: input -> { explanation }. It never recomputes availability;
// it only turns an already-decided result into a short, safe sentence.
import { Reason } from './availability.js';
import { isMinute, formatTime } from './time.js';

export const EXPLAIN_MAX_LABEL = 80;
export const EXPLAIN_MAX_LEN = 200;

const VALID_REASONS = new Set(Object.values(Reason));

function sentenceCount(text) {
  const matches = text.match(/[.!?](?:\s|$)/g);
  return matches ? matches.length : 0;
}

const REASON_WORDS = {
  [Reason.OK]: 'the slot is free',
  [Reason.BLOCKED]: 'the room is blocked',
  [Reason.INVALID_RANGE]: 'the time range is not valid',
  [Reason.NOT_AFTER_NOW]: 'the start time has already passed',
  [Reason.TOO_LONG]: 'the slot is longer than the allowed maximum',
  [Reason.OVERLAP]: 'it overlaps an existing booking',
};

function build({ roomLabel, start, end, available, reason }) {
  const when = `from ${formatTime(start)} to ${formatTime(end)}`;
  if (available) {
    return `Mock explanation: ${roomLabel} is free ${when} (${REASON_WORDS[reason]}).`;
  }
  return `Mock explanation: ${roomLabel} is not available ${when} (${REASON_WORDS[reason]}).`;
}

// Returns { explanation } on success, or { explanation: fallback } on any bad
// input or bad output. Never throws.
export function explainAvailability(input, fallback = 'Mock explanation is unavailable right now.') {
  try {
    if (!input || typeof input !== 'object') return { explanation: fallback };
    const { roomLabel, start, end, available, reason } = input;
    if (typeof roomLabel !== 'string' || roomLabel.trim() === '' || roomLabel.length > EXPLAIN_MAX_LABEL) {
      return { explanation: fallback };
    }
    if (!isMinute(start) || !isMinute(end)) return { explanation: fallback };
    if (typeof available !== 'boolean') return { explanation: fallback };
    if (!VALID_REASONS.has(reason)) return { explanation: fallback };

    const explanation = build({ roomLabel, start, end, available, reason });
    if (typeof explanation !== 'string' || explanation.trim() === '' || explanation.length > EXPLAIN_MAX_LEN) {
      return { explanation: fallback };
    }
    if (sentenceCount(explanation) > 2) return { explanation: fallback };
    return { explanation };
  } catch {
    return { explanation: fallback };
  }
}

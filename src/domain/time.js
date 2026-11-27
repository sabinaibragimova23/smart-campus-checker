// The only place that converts between "HH:MM" and minutes after midnight.

export const DAY_START = 0;
export const DAY_END = 1440; // 24:00 is a valid end time

// AC1 says "integer minutes". Number.isInteger also rejects booleans and strings,
// same idea as _is_minute() in my A3 Python version.
export function isMinute(value) {
  return Number.isInteger(value);
}

// "11:00" -> 660, "24:00" -> 1440, anything else -> null
export function parseTime(text) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(text).trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (minutes > 59) return null;
  if (hours > 24 || (hours === 24 && minutes !== 0)) return null;
  return hours * 60 + minutes;
}

// 660 -> "11:00"
export function formatTime(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatRange(start, end) {
  return `${formatTime(start)}–${formatTime(end)}`;
}


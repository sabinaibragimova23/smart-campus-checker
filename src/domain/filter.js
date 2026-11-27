// Room filtering F1-F2. Blocked rooms are NOT removed here on purpose:
// they stay visible with a "Blocked" tag, and checkAvailability() never says Available for them (F3).

export const MIN_ATTENDEES = 1;
export const MAX_ATTENDEES = 500;

// "12" -> 12; "", "0", "2.5", "abc" -> null
export function parseAttendees(text) {
  const trimmed = String(text).trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= MIN_ATTENDEES && value <= MAX_ATTENDEES ? value : null;
}

export function matchesRequirements(room, { attendees, equipment = [] }) {
  const bigEnough = room.capacity >= attendees;                          // F1
  const hasAll = equipment.every((item) => room.equipment.includes(item)); // F2
  return bigEnough && hasAll;
}

export function filterRooms(rooms, requirements) {
  return rooms.filter((room) => matchesRequirements(room, requirements));
}


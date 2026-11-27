// Fictional data only. No API, no database.
// Everything is deep-frozen, so no code can change bookings by accident (AC5).

export const NOW = 540; // fixed current time: 09:00

export const EQUIPMENT = Object.freeze([
  Object.freeze({ id: 'projector', label: 'Projector' }),
  Object.freeze({ id: 'whiteboard', label: 'Whiteboard' }),
  Object.freeze({ id: 'computers', label: 'Computers' }),
  Object.freeze({ id: 'video-call', label: 'Video call' }),
]);

const RAW_ROOMS = [
  { id: 'B-204', name: 'Room B-204', capacity: 30, equipment: ['projector', 'whiteboard'], blocked: false,
    bookings: [{ start: 600, end: 660, title: 'Software Engineering' }] },
  { id: 'A101', name: 'Lecture Hall A101', capacity: 40, equipment: ['projector', 'whiteboard'], blocked: false,
    bookings: [{ start: 780, end: 840, title: 'Calculus I' }] },
  { id: 'B202', name: 'Seminar Room B202', capacity: 25, equipment: ['whiteboard'], blocked: true,
    bookings: [] },
  { id: 'C303', name: 'Computer Lab C303', capacity: 30, equipment: ['projector', 'computers'], blocked: false,
    bookings: [{ start: 720, end: 840, title: 'Python Lab' }] },
  { id: 'D104', name: 'Meeting Room D104', capacity: 8, equipment: ['whiteboard', 'video-call'], blocked: false,
    bookings: [{ start: 570, end: 630, title: 'Club meeting' }, { start: 900, end: 960, title: 'Thesis consult' }] },
];

export function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export const ROOMS = deepFreeze(RAW_ROOMS);

export function findRoom(rooms, id) {
  return rooms.find((room) => room.id === id) || null;
}

export function equipmentLabel(id) {
  const item = EQUIPMENT.find((e) => e.id === id);
  return item ? item.label : id;
}


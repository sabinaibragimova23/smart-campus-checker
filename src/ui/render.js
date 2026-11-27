// Presentation only: takes data, writes DOM. No booking rules in here.
import { DAY_END, formatTime } from '../domain/time.js';
import { EQUIPMENT, equipmentLabel } from '../data/rooms.js';

const pct = (minutes) => `${(minutes / DAY_END) * 100}%`;

function el(doc, tag, props = {}, children = []) {
  const node = doc.createElement(tag);
  Object.entries(props).forEach(([key, value]) => {
    if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  });
  children.forEach((child) => node.append(child));
  return node;
}

const equipmentText = (room) => room.equipment.map(equipmentLabel).join(', ');

export function renderEquipmentFilter(container) {
  const doc = container.ownerDocument;
  container.replaceChildren(...EQUIPMENT.map((item) =>
    el(doc, 'label', {}, [el(doc, 'input', { type: 'checkbox', name: 'equipment', value: item.id }), ` ${item.label}`])));
}

export function renderRoomList(listEl, emptyEl, rooms, selectedId) {
  const doc = listEl.ownerDocument;
  listEl.replaceChildren(...rooms.map((room) => {
    const title = el(doc, 'strong', { textContent: room.name });
    const parts = [title];
    if (room.blocked) parts.push(el(doc, 'span', { className: 'tag tag-blocked', textContent: 'Blocked' }));
    parts.push(el(doc, 'br'), el(doc, 'span', { className: 'meta', textContent: `${room.capacity} seats · ${equipmentText(room)}` }));
    const radio = el(doc, 'input', { type: 'radio', name: 'room', value: room.id, checked: room.id === selectedId });
    return el(doc, 'li', {}, [el(doc, 'label', { className: 'room-option', dataset: { roomId: room.id } }, [radio, el(doc, 'span', {}, parts)])]);
  }));
  // F4: clear empty state
  emptyEl.hidden = rooms.length > 0;
  emptyEl.replaceChildren(
    el(doc, 'strong', { textContent: 'No rooms match your requirements.' }),
    'Try fewer attendees or fewer equipment items.',
  );
}

export function renderAttendeesError(inputEl, errorEl, message) {
  errorEl.hidden = !message;
  errorEl.textContent = message || '';
  inputEl.classList.toggle('error', !!message);
}

export function renderRoomDetails(parts, room, now) {
  const { nameEl, metaEl, pillEl, bookingsEl, timelineEl } = parts;
  const doc = bookingsEl.ownerDocument;
  timelineEl.replaceChildren(); // always start clean (A3 note: old bars used to pile up)
  if (!room) {
    nameEl.textContent = 'No room selected';
    metaEl.textContent = 'Pick a room from the list above.';
    pillEl.hidden = true;
    bookingsEl.replaceChildren();
    return;
  }
  nameEl.textContent = room.name;
  metaEl.textContent = `${room.capacity} seats · ${equipmentText(room)}`;
  pillEl.hidden = false;
  pillEl.textContent = room.blocked ? 'Blocked' : 'Open';
  pillEl.className = `pill ${room.blocked ? 'pill-blocked' : 'pill-open'}`;
  bookingsEl.replaceChildren(...(room.bookings.length === 0
    ? [el(doc, 'li', { className: 'none', textContent: 'No bookings today.' })]
    : room.bookings.map((b) => el(doc, 'li', { textContent: `${formatTime(b.start)} – ${formatTime(b.end)} · ${b.title}` }))));
  timelineEl.append(el(doc, 'div', { className: 'tl-now', style: `left:${pct(now)}` }));
  room.bookings.forEach((b) => timelineEl.append(bar(doc, b.start, b.end, 'tl-booked')));
}

export function renderRequestedSlot(timelineEl, start, end, ok) {
  timelineEl.querySelector('.tl-requested')?.remove();
  if (start === null || end === null || end <= start) return;
  timelineEl.append(bar(timelineEl.ownerDocument, start, end, `tl-requested ${ok ? 'ok' : 'bad'}`));
}

function bar(doc, start, end, cls) {
  return el(doc, 'div', { className: `tl-bar ${cls}`, style: `left:${pct(start)};width:${pct(end - start)}` });
}

const TITLES = { available: 'Available', unavailable: 'Unavailable', invalid: 'Invalid input' };

export function renderResult(box, status, reason) {
  if (!status) { box.hidden = true; return; }
  const doc = box.ownerDocument;
  box.hidden = false;
  box.dataset.status = status;
  box.className = `result result-${status}`;
  box.replaceChildren(
    el(doc, 'strong', { className: 'result-title', textContent: TITLES[status] }),
    el(doc, 'p', { className: 'result-reason', textContent: reason }),
  );
}

// Renders the mock-explanation box. text === null hides it, 'loading' shows a
// neutral "Preparing mock explanation..." note, any other string is shown verbatim.
export function renderExplain(box, text) {
  if (!text) { box.hidden = true; box.replaceChildren(); return; }
  const doc = box.ownerDocument;
  box.hidden = false;
  box.className = 'explain';
  const note = text === 'loading' ? 'Preparing mock explanation...' : text;
  box.replaceChildren(
    el(doc, 'strong', { className: 'explain-title', textContent: 'Mock explanation' }),
    el(doc, 'p', { className: 'explain-text', textContent: note }),
  );
}


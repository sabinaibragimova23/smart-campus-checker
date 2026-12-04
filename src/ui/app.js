// Wires the page together: state + events. Rules come from domain/, texts from messages.js,
// drawing from render.js. mountApp() gets the document as a parameter so tests can use jsdom.
import { findRoom } from '../data/rooms.js';
import { parseTime, formatTime } from '../domain/time.js';
import { checkAvailability } from '../domain/availability.js';
import { parseAttendees, filterRooms } from '../domain/filter.js';
import { INPUT_MESSAGES, availabilityMessage, EXPLAIN_FALLBACK } from './messages.js';
import { explainAvailability } from '../domain/explain.js';
import * as render from './render.js';

export function mountApp(doc, { rooms, now }) {
  const $ = (id) => doc.getElementById(id);
  const ui = {
    attendees: $('attendees'), attendeesError: $('attendees-error'), equipment: $('equipment'),
    roomList: $('room-list'), emptyState: $('empty-state'), now: $('now'),
    details: { nameEl: $('room-name'), metaEl: $('room-meta'), pillEl: $('status-pill'), bookingsEl: $('bookings'), timelineEl: $('timeline') },
    form: $('check-form'), start: $('start'), duration: $('duration'), result: $('result'),
    explainBtn: $('explain-btn'), explainBox: $('explain'),
  };

  const state = { selectedId: 'B-204', lastRequest: null };
  const explainState = { lastResult: null };

  const selectedRoom = () => findRoom(rooms, state.selectedId);
  const chosenEquipment = () =>
    [...ui.equipment.querySelectorAll('input[name="equipment"]:checked')].map((box) => box.value);

  function visibleRooms() {
    const attendees = parseAttendees(ui.attendees.value);
    render.renderAttendeesError(ui.attendees, ui.attendeesError, attendees === null ? INPUT_MESSAGES.badAttendees : '');
    if (attendees === null) return null;
    return filterRooms(rooms, { attendees, equipment: chosenEquipment() });
  }

  function readTimes(startText, durationText) {
    const checks = [
      [startText.trim() === '', ui.start, INPUT_MESSAGES.emptyStart],
      [durationText.trim() === '', ui.duration, INPUT_MESSAGES.emptyDuration],
      [parseTime(startText) === null, ui.start, INPUT_MESSAGES.badStart(startText)],
      [/^\d+$/.test(durationText.trim()) && Number(durationText.trim()) > 120, ui.duration, INPUT_MESSAGES.tooLongDuration(durationText.trim())],
      [/^\d+$/.test(durationText.trim()) === false, ui.duration, INPUT_MESSAGES.badDuration(durationText)],
    ];
    const failed = checks.find(([bad]) => bad);
    if (failed) {
      failed[1].classList.add('error');
      return { error: failed[2] };
    }
    const start = parseTime(startText);
    const duration = Number(durationText.trim());
    if (duration < 1 || duration > 120) {
      ui.duration.classList.add('error');
      return { error: INPUT_MESSAGES.badDuration(durationText) };
    }
    return { start, end: start + duration };
  }

  function runCheck(startText, durationText) {
    ui.explainBtn.hidden = true;
    render.renderExplain(ui.explainBox, null);
    explainState.lastResult = null;
    const room = selectedRoom();
    if (!room) return render.renderResult(ui.result, 'invalid', INPUT_MESSAGES.noRoom);
    const times = readTimes(startText, durationText);
    if (times.error) return render.renderResult(ui.result, 'invalid', times.error);

    state.lastRequest = { startText, durationText };
    const result = checkAvailability({ start: times.start, end: times.end, now, room });
    const message = availabilityMessage(result, { room, now, startText: startText.trim(), end: times.end });
    render.renderResult(ui.result, result.available ? 'available' : 'unavailable', message);
    render.renderRequestedSlot(ui.details.timelineEl, times.start, times.end, result.available);
    explainState.lastResult = { roomLabel: room.name, start: times.start, end: times.end, available: result.available, reason: result.reason };
    ui.explainBtn.hidden = false;
    render.renderExplain(ui.explainBox, null);
  }

  function refreshRoomList() {
    const filtered = visibleRooms();
    const shown = filtered || [];
    const keepSelection = shown.some((room) => room.id === state.selectedId);
    if (!keepSelection && state.selectedId !== null) {
      // F5: the chosen room disappeared, so its old answer must disappear too
      state.selectedId = null;
      state.lastRequest = null;
      render.renderResult(ui.result, null);
      ui.explainBtn.hidden = true;
      render.renderExplain(ui.explainBox, null);
      explainState.lastResult = null;
      render.renderRoomDetails(ui.details, null, now);
    }
    render.renderRoomList(ui.roomList, ui.emptyState, shown, state.selectedId);
    if (filtered === null) ui.emptyState.hidden = true; // the field error already explains it
  }

  function selectRoom(id) {
    state.selectedId = id;
    render.renderRoomDetails(ui.details, selectedRoom(), now);
    // F5: same time slot, new room's bookings
    if (state.lastRequest) {
      runCheck(state.lastRequest.startText, state.lastRequest.durationText);
    } else {
      render.renderResult(ui.result, null);
      ui.explainBtn.hidden = true;
      render.renderExplain(ui.explainBox, null);
      explainState.lastResult = null;
    }
  }

  function explainLast() {
    render.renderExplain(ui.explainBox, 'loading');
    const data = explainState.lastResult;
    if (!data) {
      render.renderExplain(ui.explainBox, EXPLAIN_FALLBACK);
      return;
    }
    // Mock adapter: synchronous, no network, no keys. Never changes availability or bookings.
    const out = explainAvailability(data, EXPLAIN_FALLBACK);
    render.renderExplain(ui.explainBox, out.explanation);
  }

  ui.explainBtn.addEventListener('click', explainLast);
  ui.form.addEventListener('submit', (event) => {
    event.preventDefault();
    runCheck(ui.start.value, ui.duration.value);
  });
  ui.roomList.addEventListener('change', (event) => {
    if (event.target.name === 'room') selectRoom(event.target.value);
  });
  ui.attendees.addEventListener('input', refreshRoomList);
  ui.equipment.addEventListener('change', refreshRoomList);
  [ui.start, ui.duration].forEach((input) => input.addEventListener('input', () => input.classList.remove('error')));

  ui.now.textContent = formatTime(now); // one source of truth for "now"
  render.renderEquipmentFilter(ui.equipment);
  refreshRoomList();
  render.renderRoomDetails(ui.details, selectedRoom(), now);
}


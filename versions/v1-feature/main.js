// Smart Campus Room Availability Checker - v1 (A4 Task 2: room catalog + filters)
// Feature added directly into the old single file, BEFORE refactoring (Task 3).

var now = 540; // 09:00

var rooms = [
  { id: 'B-204', name: 'Room B-204', capacity: 30, equipment: ['projector', 'whiteboard'], blocked: false,
    bookings: [{ start: 600, end: 660, title: 'Software Engineering' }] },
  { id: 'A101', name: 'Lecture Hall A101', capacity: 40, equipment: ['projector', 'whiteboard'], blocked: false,
    bookings: [{ start: 780, end: 840, title: 'Calculus I' }] },
  { id: 'B202', name: 'Seminar Room B202', capacity: 25, equipment: ['whiteboard'], blocked: true,
    bookings: [] },
  { id: 'C303', name: 'Computer Lab C303', capacity: 30, equipment: ['projector', 'computers'], blocked: false,
    bookings: [{ start: 720, end: 840, title: 'Python Lab' }] },
  { id: 'D104', name: 'Meeting Room D104', capacity: 8, equipment: ['whiteboard', 'video-call'], blocked: false,
    bookings: [{ start: 570, end: 630, title: 'Club meeting' }, { start: 900, end: 960, title: 'Thesis consult' }] }
];
var equipmentNames = { projector: 'Projector', whiteboard: 'Whiteboard', computers: 'Computers', 'video-call': 'Video call' };

var selectedId = 'B-204';
var lastRequest = null; // { startText, endText } of the last check

var form = document.getElementById('check-form');
var startInput = document.getElementById('start');
var endInput = document.getElementById('end');
var resultBox = document.getElementById('result');
var attendeesInput = document.getElementById('attendees');

function toMinutes(value) {
  var m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  var h = parseInt(m[1], 10);
  var min = parseInt(m[2], 10);
  if (min > 59) return null;
  if (h > 24 || (h === 24 && min !== 0)) return null;
  return h * 60 + min;
}

function getRoom(id) {
  for (var i = 0; i < rooms.length; i++) if (rooms[i].id === id) return rooms[i];
  return null;
}

function selectedEquipment() {
  var boxes = document.querySelectorAll('input[name="equipment"]:checked');
  var list = [];
  for (var i = 0; i < boxes.length; i++) list.push(boxes[i].value);
  return list;
}

function renderEquipmentFilter() {
  var box = document.getElementById('equipment');
  Object.keys(equipmentNames).forEach(function (key) {
    box.insertAdjacentHTML('beforeend', '<label><input type="checkbox" name="equipment" value="' + key + '"> ' + equipmentNames[key] + '</label>');
  });
}

function renderRoomList() {
  var list = document.getElementById('room-list');
  var empty = document.getElementById('empty-state');
  var err = document.getElementById('attendees-error');
  list.innerHTML = '';
  var text = attendeesInput.value.trim();
  var attendees = Number(text);
  if (text === '' || !Number.isInteger(attendees) || attendees < 1 || attendees > 500) {
    err.hidden = false;
    err.textContent = 'Enter a whole number of attendees from 1 to 500.';
    attendeesInput.classList.add('error');
    empty.hidden = true;
    return [];
  }
  err.hidden = true;
  attendeesInput.classList.remove('error');
  var need = selectedEquipment();
  var shown = [];
  rooms.forEach(function (room) {
    if (room.capacity < attendees) return;
    for (var i = 0; i < need.length; i++) if (room.equipment.indexOf(need[i]) === -1) return;
    shown.push(room);
    var eq = room.equipment.map(function (e) { return equipmentNames[e]; }).join(', ');
    list.insertAdjacentHTML('beforeend', '<li><label class="room-option" data-room-id="' + room.id + '">' +
      '<input type="radio" name="room" value="' + room.id + '"' + (room.id === selectedId ? ' checked' : '') + '>' +
      '<span><strong>' + room.name + '</strong>' + (room.blocked ? '<span class="tag tag-blocked">Blocked</span>' : '') +
      '<br><span class="meta">' + room.capacity + ' seats · ' + eq + '</span></span></label></li>');
  });
  if (shown.length === 0) {
    empty.hidden = false;
    empty.innerHTML = '<strong>No rooms match your requirements.</strong>Try fewer attendees or fewer equipment items.';
  } else {
    empty.hidden = true;
  }
  return shown;
}

function renderRoomDetails() {
  var room = getRoom(selectedId);
  var list = document.getElementById('bookings');
  var tl = document.getElementById('timeline');
  var pill = document.getElementById('status-pill');
  list.innerHTML = '';
  tl.innerHTML = '';
  if (!room) {
    document.getElementById('room-name').textContent = 'No room selected';
    document.getElementById('room-meta').textContent = 'Pick a room from the list above.';
    pill.hidden = true;
    return;
  }
  document.getElementById('room-name').textContent = room.name;
  document.getElementById('room-meta').textContent = room.capacity + ' seats · ' +
    room.equipment.map(function (e) { return equipmentNames[e]; }).join(', ');
  pill.hidden = false;
  pill.textContent = room.blocked ? 'Blocked' : 'Open';
  pill.className = 'pill ' + (room.blocked ? 'pill-blocked' : 'pill-open');
  if (room.bookings.length === 0) list.innerHTML = '<li class="none">No bookings today.</li>';
  room.bookings.forEach(function (b) {
    var s = String(Math.floor(b.start / 60)).padStart(2, '0') + ':' + String(b.start % 60).padStart(2, '0');
    var e = String(Math.floor(b.end / 60)).padStart(2, '0') + ':' + String(b.end % 60).padStart(2, '0');
    var li = document.createElement('li');
    li.textContent = s + ' – ' + e + ' · ' + b.title;
    list.appendChild(li);
  });
  tl.insertAdjacentHTML('beforeend', '<div class="tl-now" style="left:' + (now / 1440 * 100) + '%"></div>');
  room.bookings.forEach(function (b) {
    tl.insertAdjacentHTML('beforeend', '<div class="tl-bar tl-booked" style="left:' + (b.start / 1440 * 100) +
      '%;width:' + ((b.end - b.start) / 1440 * 100) + '%"></div>');
  });
}

function renderRequestedSlot(start, end, ok) {
  var tl = document.getElementById('timeline');
  var old = tl.querySelector('.tl-requested');
  if (old) old.remove();
  tl.insertAdjacentHTML('beforeend', '<div class="tl-bar tl-requested ' + (ok ? 'ok' : 'bad') + '" style="left:' +
    (start / 1440 * 100) + '%;width:' + ((end - start) / 1440 * 100) + '%"></div>');
}

function showResult(status, title, reason) {
  resultBox.hidden = false;
  resultBox.dataset.status = status;
  resultBox.className = 'result result-' + status;
  resultBox.innerHTML = '<strong class="result-title">' + title + '</strong><p class="result-reason">' + reason + '</p>';
}

function runCheck(startText, endText) {
  var room = getRoom(selectedId);
  if (!room) {
    showResult('invalid', 'Invalid input', 'Choose a room from the list first.');
    return;
  }
  if (startText.trim() === '') {
    startInput.classList.add('error');
    showResult('invalid', 'Invalid input', 'Please enter a start time in HH:MM format.');
    return;
  }
  if (endText.trim() === '') {
    endInput.classList.add('error');
    showResult('invalid', 'Invalid input', 'Please enter an end time in HH:MM format.');
    return;
  }
  var start = toMinutes(startText);
  if (start === null) {
    startInput.classList.add('error');
    showResult('invalid', 'Invalid input', 'Start time "' + startText + '" is not a valid time. Use HH:MM, for example 11:00.');
    return;
  }
  var end = toMinutes(endText);
  if (end === null) {
    endInput.classList.add('error');
    showResult('invalid', 'Invalid input', 'End time "' + endText + '" is not a valid time. Use HH:MM, for example 12:00.');
    return;
  }
  lastRequest = { startText: startText, endText: endText };

  if (room.blocked) {
    showResult('unavailable', 'Unavailable', room.name + ' is blocked, so no time slot can be booked.');
    renderRequestedSlot(start, end, false);
    return;
  }
  if (start >= end) {
    showResult('unavailable', 'Unavailable', 'End time must be later than start time.');
    return;
  }
  if (start <= now) {
    showResult('unavailable', 'Unavailable', 'Start time must be after the current time (' +
      String(Math.floor(now / 60)).padStart(2, '0') + ':' + String(now % 60).padStart(2, '0') + ').');
    renderRequestedSlot(start, end, false);
    return;
  }
  if (end - start > 120) {
    showResult('unavailable', 'Unavailable', 'A booking can be at most 120 minutes long (yours is ' + (end - start) + ' minutes).');
    renderRequestedSlot(start, end, false);
    return;
  }
  for (var i = 0; i < room.bookings.length; i++) {
    var b = room.bookings[i];
    if (start < b.end && b.start < end) {
      var bs = String(Math.floor(b.start / 60)).padStart(2, '0') + ':' + String(b.start % 60).padStart(2, '0');
      var be = String(Math.floor(b.end / 60)).padStart(2, '0') + ':' + String(b.end % 60).padStart(2, '0');
      showResult('unavailable', 'Unavailable', 'This time overlaps an existing booking (' + bs + '–' + be +
        '). A booking that starts exactly when another ends is allowed.');
      renderRequestedSlot(start, end, false);
      return;
    }
  }
  showResult('available', 'Available', room.name + ' is free from ' + startText.trim() + ' to ' + endText.trim() + '.');
  renderRequestedSlot(start, end, true);
}

function onFiltersChanged() {
  var shown = renderRoomList();
  var stillThere = shown.some(function (r) { return r.id === selectedId; });
  if (!stillThere && selectedId !== null) {
    selectedId = null;
    lastRequest = null;
    resultBox.hidden = true;
    renderRoomDetails();
  }
}

form.addEventListener('submit', function (ev) {
  ev.preventDefault();
  runCheck(startInput.value, endInput.value);
});

document.getElementById('room-list').addEventListener('change', function (ev) {
  if (ev.target.name !== 'room') return;
  selectedId = ev.target.value;
  renderRoomDetails();
  if (lastRequest) runCheck(lastRequest.startText, lastRequest.endText);
  else resultBox.hidden = true;
});

attendeesInput.addEventListener('input', onFiltersChanged);
document.getElementById('equipment').addEventListener('change', onFiltersChanged);

;[startInput, endInput].forEach(function (input) {
  input.addEventListener('input', function () { input.classList.remove('error'); });
});

renderEquipmentFilter();
renderRoomList();
renderRoomDetails();


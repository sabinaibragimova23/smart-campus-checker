// Smart Campus Room Availability Checker - Room B-204
// Reconstructed A3 final page (Bolt.new Version 3, after the semicolon fix and the timeline).
// Everything lives in this one file: data, rules, formatting and DOM code.

var now = 540; // 09:00
var blocked = false;
var bookings = [{ start: 600, end: 660 }]; // 10:00-11:00

var form = document.getElementById('check-form');
var startInput = document.getElementById('start');
var endInput = document.getElementById('end');
var resultBox = document.getElementById('result');
var toggle = document.getElementById('blocked-toggle');
var pill = document.getElementById('status-pill');

function toMinutes(value) {
  var m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  var h = parseInt(m[1], 10);
  var min = parseInt(m[2], 10);
  if (min > 59) return null;
  if (h > 24 || (h === 24 && min !== 0)) return null;
  return h * 60 + min;
}

function renderBookings() {
  var list = document.getElementById('bookings');
  list.innerHTML = '';
  bookings.forEach(function (b) {
    var s = String(Math.floor(b.start / 60)).padStart(2, '0') + ':' + String(b.start % 60).padStart(2, '0');
    var e = String(Math.floor(b.end / 60)).padStart(2, '0') + ':' + String(b.end % 60).padStart(2, '0');
    var li = document.createElement('li');
    li.textContent = s + ' – ' + e;
    list.appendChild(li);
  });
}

function renderTimeline() {
  var tl = document.getElementById('timeline');
  tl.insertAdjacentHTML('beforeend', '<div class="tl-now" style="left:' + (now / 1440 * 100) + '%"></div>');
  bookings.forEach(function (b) {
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

form.addEventListener('submit', function (ev) {
  ev.preventDefault();
  var startText = startInput.value;
  var endText = endInput.value;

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

  if (blocked) {
    showResult('unavailable', 'Unavailable', 'Room B-204 is blocked, so no time slot can be booked.');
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
  for (var i = 0; i < bookings.length; i++) {
    var b = bookings[i];
    if (start < b.end && b.start < end) {
      var bs = String(Math.floor(b.start / 60)).padStart(2, '0') + ':' + String(b.start % 60).padStart(2, '0');
      var be = String(Math.floor(b.end / 60)).padStart(2, '0') + ':' + String(b.end % 60).padStart(2, '0');
      showResult('unavailable', 'Unavailable', 'This time overlaps an existing booking (' + bs + '–' + be +
        '). A booking that starts exactly when another ends is allowed.');
      renderRequestedSlot(start, end, false);
      return;
    }
  }
  showResult('available', 'Available', 'Room B-204 is free from ' + startText.trim() + ' to ' + endText.trim() + '.');
  renderRequestedSlot(start, end, true);
});

toggle.addEventListener('change', function () {
  blocked = toggle.checked;
  pill.textContent = blocked ? 'Blocked' : 'Open';
  pill.className = 'pill ' + (blocked ? 'pill-blocked' : 'pill-open');
  resultBox.hidden = true;
});

;[startInput, endInput].forEach(function (input) {
  input.addEventListener('input', function () { input.classList.remove('error'); });
});

renderBookings();
renderTimeline();


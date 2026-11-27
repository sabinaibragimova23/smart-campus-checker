// Refactoring check: feed the same inputs to v1 (before refactor) and final (after)
// and compare the exact status + message the user sees. Prints every difference.
import { loadApp } from '../tests/helpers/loadApp.js';

const rooms = ['B-204', 'A101', 'B202', 'C303', 'D104'];
const slots = [
  ['11:00', '12:00'], ['10:30', '11:30'], ['12:00', '14:00'], ['12:00', '14:01'], ['09:00', '09:30'],
  ['09:01', '10:00'], ['08:00', '08:30'], ['13:00', '12:00'], ['12:00', '12:00'], ['22:00', '24:00'],
  ['23:00', '24:01'], ['abc', '12:00'], ['11:00', 'xyz'], ['', '12:00'], ['11:00', ''], ['10:00', '11:00'],
  ['14:00', '15:00'], ['15:30', '16:30'], ['9:30', '10:30'], ['11:60', '12:00'],
];

let cases = 0;
let diffs = 0;
for (const room of rooms) {
  for (const [s, e] of slots) {
    const out = [];
    for (const v of ['v1', 'final']) {
      const ui = await loadApp(v);
      ui.selectRoom(room);
      const r = ui.check(s, e);
      out.push(`${r.status} | ${r.text}`);
    }
    cases++;
    if (out[0] !== out[1]) {
      diffs++;
      console.log(`DIFF ${room} ${s}-${e}\n  v1:    ${out[0]}\n  final: ${out[1]}`);
    }
  }
}
// filtering scenarios
const filterCases = [[1, []], [30, []], [31, []], [8, ['video-call']], [1, ['projector', 'computers']], [200, []], [10, ['whiteboard']]];
for (const [n, eq] of filterCases) {
  const out = [];
  for (const v of ['v1', 'final']) {
    const ui = await loadApp(v);
    ui.setAttendees(n);
    eq.forEach((id) => ui.toggleEquipment(id));
    out.push(ui.listedRooms().join(',') + ' | empty=' + ui.visible('#empty-state'));
  }
  cases++;
  if (out[0] !== out[1]) { diffs++; console.log(`DIFF filter ${n} ${eq}\n  v1: ${out[0]}\n  final: ${out[1]}`); }
}
console.log(`compared ${cases} scenarios (${rooms.length} rooms x ${slots.length} slots + ${filterCases.length} filter cases): ${diffs} differences`);
process.exit(diffs ? 1 : 0);


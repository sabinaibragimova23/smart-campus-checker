// AC regression check against the A3 baseline: room B-204 only (the one room v0 has).
import { loadApp } from '../tests/helpers/loadApp.js';
const slots = [['11:00','12:00'],['10:30','11:30'],['12:00','14:00'],['12:00','14:01'],['09:00','09:30'],['09:01','10:00'],
  ['13:00','12:00'],['12:00','12:00'],['22:00','24:00'],['23:00','24:01'],['abc','12:00'],['11:00','xyz'],['','12:00'],['11:00',''],
  ['10:00','11:00'],['9:30','10:30'],['11:60','12:00'],['08:00','08:30']];
let diffs = 0;
for (const [s, e] of slots) {
  const out = [];
  for (const v of ['v0', 'final']) { const ui = await loadApp(v); ui.selectRoom('B-204'); const r = ui.check(s, e); out.push(`${r.status} | ${r.text}`); }
  if (out[0] !== out[1]) { diffs++; console.log(`DIFF ${s}-${e}\n  v0:    ${out[0]}\n  final: ${out[1]}`); }
}
console.log(`compared ${slots.length} B-204 scenarios v0 vs final: ${diffs} differences`);


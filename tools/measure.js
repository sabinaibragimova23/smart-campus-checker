// Counts duplicated logic + structure for each version. Plain regex search over the JS source,
// so anyone can re-run it: node tools/measure.js
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const versions = {
  'v0 (A3 baseline)': ['versions/v0-a3-baseline/main.js'],
  'v1 (feature, before refactor)': ['versions/v1-feature/main.js'],
  'final (refactored)': walk('src'),
};
function walk(dir) {
  return readdirSync(dir).flatMap((f) => { const p = path.join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
}
// each pattern = one kind of logic; every match = one place that implements it
const patterns = {
  'minutes -> HH:MM formatting': /Math\.floor\([^)]*\/ 60\)/g,
  'HH:MM parsing regex': /\\d\{1,2\}\):\(\\d\{2\}\)/g,
  'overlap condition': /start < [\w.]*end && [\w.]*start < end|a\.start < b\.end/g,
  'duration limit check (> 120 / MAX_DURATION)': /> 120\b|> MAX_DURATION/g,
  'day length literal 1440': /\b1440\b/g,
  'copy-pasted invalid-input result calls': /showResult\('invalid'/g,
  'equipment label mapping': /equipmentNames\[e\]|map\(equipmentLabel\)/g,
};
const rows = [];
for (const [name, files] of Object.entries(versions)) {
  const src = files.map((f) => readFileSync(f, 'utf8'));
  const all = src.join('\n').replace(/\/\/.*$/gm, ''); // ignore comments
  const counts = Object.fromEntries(Object.entries(patterns).map(([k, re]) => [k, (all.match(re) || []).length]));
  const loc = src.reduce((n, s) => n + s.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//')).length, 0);
  const fns = (all.match(/function \w+\s*\(|export function \w+/g) || []).length;
  rows.push({ name, files: files.length, loc, fns, counts });
}
console.log('Measured on ' + new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Almaty' }) + ' (UTC+5)\n');
for (const r of rows) {
  console.log(`== ${r.name}: ${r.files} JS file(s), ${r.loc} non-empty non-comment lines, ${r.fns} named functions`);
  let total = 0;
  for (const [k, v] of Object.entries(r.counts)) { console.log(`   ${String(v).padStart(2)}  ${k}`); total += v; }
  console.log(`   ${String(total).padStart(2)}  TOTAL places`);
}
console.log('\nPer-file (final):');
for (const f of versions['final (refactored)']) {
  const s = readFileSync(f, 'utf8');
  console.log(`   ${f.padEnd(28)} ${s.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//')).length} lines`);
}


// Guards against confirmed repo-hygiene risks.
// R-01: legacy duplicate-rule files must not exist alongside src/domain/.
// R-02: no test file may import "vitest" (it isn't installed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function findTestFiles(dir, acc = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'node_modules' || entry === '.git') continue;
      findTestFiles(full, acc);
    } else if (entry.endsWith('.test.js')) {
      acc.push(full);
    }
  }
  return acc;
}

test('R-01: legacy duplicate-rule files must not exist', () => {
  const legacy = ['main.js', 'src/availability.js', 'src/booking.js', 'src/constants.js'];
  const present = legacy.filter((f) => existsSync(path.join(root, f)));
  assert.deepEqual(present, [], `these legacy files should be removed: ${present.join(', ')}`);
});

test('R-02: no test file imports "vitest" (it is not installed)', () => {
  const testFiles = findTestFiles(root);
  const offenders = testFiles.filter((f) => {
    const src = readFileSync(f, 'utf8');
    return /from ['"]vitest['"]/.test(src);
  });
  assert.deepEqual(offenders, [], `these test files import vitest: ${offenders.join(', ')}`);
});

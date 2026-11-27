// Runs the UI test file against one version: node tools/run-version.js v0|v1|final
// (sets APP_VERSION in a way that also works on Windows)
import { spawnSync } from 'node:child_process';

const version = process.argv[2] || 'final';
console.log(`# UI tests, APP_VERSION=${version}`);
const res = spawnSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/ui.test.js'], {
  stdio: 'inherit',
  env: { ...process.env, APP_VERSION: version },
});
process.exit(res.status ?? 1);


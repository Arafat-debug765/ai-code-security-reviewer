/**
 * Detection regression test: the Semgrep rules must still fire on known
 * vulnerable code. Skipped when semgrep isn't installed (CI installs it).
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';

function semgrepAvailable(): boolean {
  try {
    execFileSync('semgrep', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

test('injection rules flag every candidate in the fixture', { skip: !semgrepAvailable() }, () => {
  const out = execFileSync(
    'semgrep',
    ['--config', 'semgrep-rules', '--json', '--quiet', '--metrics=off', 'tests/fixtures/injection.js'],
    { encoding: 'utf8' },
  );
  const hits = (JSON.parse(out).results as { check_id: string; start: { line: number } }[])
    .map((r) => `${r.check_id.split('.').pop()}:${r.start.line}`)
    .sort();
  // Lines 8/14 are real bugs; 19/25 are decoys that Claude should reject.
  assert.deepEqual(hits, [
    'exec-with-user-input:14',
    'exec-with-user-input:19',
    'raw-sql-with-user-input:25',
    'raw-sql-with-user-input:8',
  ]);
});

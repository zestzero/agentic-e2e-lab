import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCliArguments } from './cli.js';

test('CLI requires exactly one explicit spending mode', () => {
  assert.deepEqual(parseCliArguments(['--dry-run']), { dryRun: true, confirmSpend: false });
  assert.deepEqual(parseCliArguments(['--confirm-spend']), { dryRun: false, confirmSpend: true });
  assert.throws(() => parseCliArguments([]), /exactly one mode/);
  assert.throws(() => parseCliArguments(['--dry-run', '--confirm-spend']), /exactly one mode/);
  assert.throws(() => parseCliArguments(['--paid']), /Unknown argument/);
});

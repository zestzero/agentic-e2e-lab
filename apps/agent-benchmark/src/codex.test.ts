import assert from 'node:assert/strict';
import test from 'node:test';
import { CodexJsonlAdapter, parseCodexTurn } from './codex.js';
import { commandResult, QueueProcessRunner } from './test-helpers.js';

const completedJsonl = [
  JSON.stringify({ type: 'thread.started', thread_id: 'thread-123' }),
  JSON.stringify({
    type: 'turn.completed',
    usage: { input_tokens: 100, cached_input_tokens: 25, output_tokens: 12, reasoning_output_tokens: 3 }
  })
].join('\n');

test('JSONL parser reads thread and provider usage without double counting components', () => {
  const parsed = parseCodexTurn(commandResult({ stdout: completedJsonl }));
  assert.equal(parsed.threadId, 'thread-123');
  assert.deepEqual(parsed.usage, {
    inputTokens: 100,
    cachedInputTokens: 25,
    outputTokens: 12,
    reasoningOutputTokens: 3
  });
});

test('JSONL parser rejects malformed and incomplete streams', () => {
  assert.throws(() => parseCodexTurn(commandResult({ stdout: '{not json}' })), /Malformed Codex JSONL/);
  assert.throws(
    () => parseCodexTurn(commandResult({ stdout: JSON.stringify({ type: 'thread.started', thread_id: 'x' }) })),
    /turn.completed usage/
  );
});

test('adapter starts resumable sessions and resumes by explicit thread id', async () => {
  const runner = new QueueProcessRunner([
    commandResult({ stdout: completedJsonl }),
    commandResult({
      stdout: JSON.stringify({
        type: 'turn.completed',
        usage: { input_tokens: 10, cached_input_tokens: 5, output_tokens: 2, reasoning_output_tokens: 1 }
      })
    })
  ]);
  const adapter = new CodexJsonlAdapter(runner);
  await adapter.start('author tests', '/repo', '/tmp/agent-benchmark-codex-test', 1);
  await adapter.resume('thread-123', 'repair', '/repo', '/tmp/agent-benchmark-codex-test', 2);

  assert.equal(runner.calls[0].args.includes('--ephemeral'), false);
  assert.equal(runner.calls[0].args.includes('workspace-write'), true);
  assert.equal(runner.calls[1].args.includes('thread-123'), true);
  assert.equal(runner.calls[1].options.cwd, '/repo');
});

test('paid-run preflight requires authentication and stable JSONL flags', async () => {
  const runner = new QueueProcessRunner([
    commandResult({ stdout: 'codex-cli 0.139.0\n' }),
    commandResult({ stdout: 'Logged in using ChatGPT\n' }),
    commandResult({ stdout: '--json --ignore-user-config --sandbox --model\n' })
  ]);
  const adapter = new CodexJsonlAdapter(runner);

  assert.equal(await adapter.preflight('/repo'), 'codex-cli 0.139.0');
  assert.deepEqual(
    runner.calls.map((call) => call.args),
    [['--version'], ['login', 'status'], ['exec', '--help']]
  );
});

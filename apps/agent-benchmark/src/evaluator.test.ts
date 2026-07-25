import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { classifyMutationFailure, evaluateGeneratedSuite, formatRepairFeedback } from './evaluator.js';
import { commandResult, QueueProcessRunner } from './test-helpers.js';
import type { SubjectDefinition } from './types.js';

const passingReport = JSON.stringify({ suites: [], errors: [] });
const failingReport = JSON.stringify({
  suites: [
    {
      specs: [
        {
          tests: [{ results: [{ status: 'failed', errors: [{ message: 'expect(locator).toBeVisible() failed' }] }] }]
        }
      ]
    }
  ],
  errors: []
});

test('mutation evaluator counts assertion failures, restores source, and runs a control', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'agent-benchmark-evaluator-'));
  const relativePath = 'apps/example/src/app.ts';
  const target = path.join(root, relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, 'export const enabled = true;\n');
  const subject: SubjectDefinition = {
    id: 'ops-dashboard',
    appRoot: 'apps/example',
    domainRoot: 'packages/domain/example',
    generatedTestDirectory: 'apps/example/src/tests/agent',
    appPort: 4999,
    bddFeature: 'Feature: example',
    mutations: [
      {
        id: 'behavior',
        behavior: 'The behavior is disabled.',
        relativePath,
        mutate: (source) => source.replace('true', 'false')
      }
    ]
  };
  const runner = new QueueProcessRunner([
    commandResult({ stdout: passingReport }),
    commandResult({ exitStatus: 1, stdout: failingReport }),
    commandResult({ stdout: passingReport })
  ]);

  try {
    const result = await evaluateGeneratedSuite(root, subject, runner);
    assert.equal(result.baseline.passed, true);
    assert.deepEqual(result.mutations[0], {
      mutationId: 'behavior',
      killed: true,
      exitStatus: 1,
      durationMs: 1,
      failureKind: 'assertion'
    });
    assert.equal(await readFile(target, 'utf8'), 'export const enabled = true;\n');
    assert.equal(runner.calls.length, 3);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('timeouts and startup failures are infrastructure, not mutation kills', () => {
  assert.equal(classifyMutationFailure(commandResult({ timedOut: true, exitStatus: null })), 'infrastructure');
  assert.equal(
    classifyMutationFailure(commandResult({ exitStatus: 1, stdout: JSON.stringify({ suites: [], errors: ['boot'] }) })),
    'infrastructure'
  );
  assert.equal(classifyMutationFailure(commandResult({ stdout: passingReport })), null);
});

test('mutation infrastructure failures invalidate evaluation after restoration control', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'agent-benchmark-infra-'));
  const relativePath = 'apps/example/src/app.ts';
  const target = path.join(root, relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, 'export const enabled = true;\n');
  const subject: SubjectDefinition = {
    id: 'ops-dashboard',
    appRoot: 'apps/example',
    domainRoot: 'packages/domain/example',
    generatedTestDirectory: 'apps/example/src/tests/agent',
    appPort: 4999,
    bddFeature: 'Feature: example',
    mutations: [
      {
        id: 'behavior',
        behavior: 'Behavior',
        relativePath,
        mutate: (source) => source.replace('true', 'false')
      }
    ]
  };
  const runner = new QueueProcessRunner([
    commandResult({ stdout: passingReport }),
    commandResult({ exitStatus: 1, stdout: JSON.stringify({ suites: [], errors: ['server failed'] }) }),
    commandResult({ stdout: passingReport })
  ]);
  try {
    await assert.rejects(() => evaluateGeneratedSuite(root, subject, runner), /infrastructure failure/);
    assert.equal(await readFile(target, 'utf8'), 'export const enabled = true;\n');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('repair feedback is deterministic and contains only public behavior descriptions', () => {
  const feedback = formatRepairFeedback(
    [],
    { passed: true, exitStatus: 0, durationMs: 1, conciseOutput: '' },
    [{ mutationId: 'm1', killed: false, exitStatus: 0, durationMs: 1, failureKind: null }],
    [{ id: 'm1', behavior: 'Visible content does not update.', relativePath: 'secret.ts', mutate: (source) => source }]
  );
  assert.match(feedback, /m1: Visible content does not update/);
  assert.doesNotMatch(feedback, /secret\.ts/);
});

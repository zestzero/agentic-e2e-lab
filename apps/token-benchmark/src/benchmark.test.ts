import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readTranscriptFixtures, renderMarkdownReport, runTokenBenchmark } from './benchmark.js';

test('reads both transcript variants and produces delta output', async () => {
  const root = await createFixtureRoot();
  const fixtures = await readTranscriptFixtures(root);

  assert.equal(fixtures.length, 2);
  assert.deepEqual(
    fixtures.map((fixture) => fixture.variant).sort(),
    ['with-bdd', 'without-bdd']
  );

  const outputDir = path.join(await mkdtemp(path.join(os.tmpdir(), 'token-output-')), 'reports');
  const report = await runTokenBenchmark({ fixtureRoot: root, outputDir });

  assert.equal(report.summary.totals['with-bdd'].fixtureIds.length, 1);
  assert.equal(report.summary.totals['without-bdd'].fixtureIds.length, 1);
  assert.equal(typeof report.summary.delta.percentageDelta, 'number');

  const json = JSON.parse(await readFile(path.join(outputDir, 'latest.json'), 'utf8')) as typeof report;
  assert.equal(json.summary.totals['with-bdd'].messageCount, 1);

  const markdown = await readFile(path.join(outputDir, 'latest.md'), 'utf8');
  assert.match(markdown, /\| Variant \| Fixtures \| Messages \| Characters \| Estimated tokens \|/);
  assert.match(markdown, /With BDD vs without BDD/);
});

test('rejects malformed transcript fixtures', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'token-fixtures-bad-'));
  await mkdir(path.join(root, 'with-bdd'), { recursive: true });
  await mkdir(path.join(root, 'without-bdd'), { recursive: true });
  await writeFile(path.join(root, 'with-bdd', 'bad.json'), JSON.stringify({ id: 'bad', variant: 'with-bdd' }));
  await writeFile(path.join(root, 'without-bdd', 'ok.json'), JSON.stringify(validFixture('without-bdd')));

  await assert.rejects(() => readTranscriptFixtures(root), /requires a non-empty description/);
});

test('markdown report includes comparison table', async () => {
  const root = await createFixtureRoot();
  const report = await runTokenBenchmark({
    fixtureRoot: root,
    outputDir: path.join(await mkdtemp(path.join(os.tmpdir(), 'token-output-md-')), 'reports')
  });

  const markdown = renderMarkdownReport(report);
  assert.match(markdown, /Without BDD/);
  assert.match(markdown, /With BDD/);
  assert.match(markdown, /Percentage delta/);
});

async function createFixtureRoot() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'token-fixtures-'));
  await mkdir(path.join(root, 'with-bdd'), { recursive: true });
  await mkdir(path.join(root, 'without-bdd'), { recursive: true });
  await writeFile(path.join(root, 'with-bdd', 'fixture.json'), JSON.stringify(validFixture('with-bdd')));
  await writeFile(path.join(root, 'without-bdd', 'fixture.json'), JSON.stringify(validFixture('without-bdd')));
  return root;
}

function validFixture(variant: 'with-bdd' | 'without-bdd') {
  return {
    id: `${variant}-fixture`,
    variant,
    description: `${variant} test fixture`,
    messages: [
      {
        role: 'user',
        content: variant === 'with-bdd' ? 'Write tests from this BDD scenario.' : 'Explore the app and write tests.'
      }
    ]
  };
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { assertPromptParity, renderPrompt, subjectDefinitions, trialMatrix } from './subjects.js';

test('trial matrix contains three interleaved trials per subject and condition', () => {
  assert.equal(trialMatrix.length, 12);
  assert.deepEqual(
    trialMatrix.map((entry) => entry.ordinal),
    Array.from({ length: 12 }, (_, index) => index + 1)
  );
  for (const subject of Object.keys(subjectDefinitions)) {
    for (const condition of ['without-bdd', 'with-bdd']) {
      const entries = trialMatrix.filter((entry) => entry.subject === subject && entry.condition === condition);
      assert.deepEqual(
        entries.map((entry) => entry.trialNumber).sort(),
        [1, 2, 3]
      );
    }
  }
});

test('BDD block is the only condition-specific prompt content', () => {
  for (const subject of Object.values(subjectDefinitions)) {
    assert.doesNotThrow(() => assertPromptParity(subject));
    const withoutBdd = renderPrompt(subject, 'without-bdd');
    const withBdd = renderPrompt(subject, 'with-bdd');
    assert.equal(withBdd, `${withoutBdd.trimEnd()}\n\nBDD acceptance feature:\n\n${subject.bddFeature}\n`);
    assert.equal(withoutBdd.includes(subject.bddFeature), false);
  }
});

test('all mutations change exactly one planned source shape', () => {
  const contact = `setErrors(nextErrors);\nsetConfirmation(\`Thanks, \${normalizedName}. Your demo request for \${companySizeLabel} people is confirmed.\`);`;
  const definitions = subjectDefinitions['tempo-marketing'].mutations.filter((mutation) =>
    mutation.relativePath.endsWith('contact-page.tsx')
  );
  for (const definition of definitions) {
    assert.notEqual(definition.mutate(contact), contact);
  }
});

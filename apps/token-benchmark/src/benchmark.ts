import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  summarizeTokenUsage,
  validateTranscriptFixture,
  type TokenBenchmarkVariant,
  type TokenUsageSummary,
  type TranscriptFixture
} from '@shared/metrics';

export interface TokenBenchmarkReport {
  generatedAt: string;
  fixtureRoot: string;
  fixtures: Array<{
    id: string;
    variant: TokenBenchmarkVariant;
    description: string;
  }>;
  summary: TokenUsageSummary;
  note: string;
}

export interface TokenBenchmarkPaths {
  fixtureRoot: string;
  outputDir: string;
}

const variants: TokenBenchmarkVariant[] = ['without-bdd', 'with-bdd'];

export async function runTokenBenchmark(paths: TokenBenchmarkPaths): Promise<TokenBenchmarkReport> {
  const fixtures = await readTranscriptFixtures(paths.fixtureRoot);
  const report = createTokenBenchmarkReport(fixtures, paths.fixtureRoot);

  await mkdir(paths.outputDir, { recursive: true });
  await writeFile(path.join(paths.outputDir, 'latest.json'), `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(path.join(paths.outputDir, 'latest.md'), renderMarkdownReport(report));

  return report;
}

export async function readTranscriptFixtures(fixtureRoot: string): Promise<TranscriptFixture[]> {
  const fixtures: TranscriptFixture[] = [];

  for (const variant of variants) {
    const variantDir = path.join(fixtureRoot, variant);
    const entries = await readdir(variantDir, { withFileTypes: true });
    const jsonFiles = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .map((entry) => entry.name)
      .sort();

    if (jsonFiles.length === 0) {
      throw new Error(`Missing transcript fixtures in ${variantDir}.`);
    }

    for (const fileName of jsonFiles) {
      const filePath = path.join(variantDir, fileName);
      const fixture = validateTranscriptFixture(JSON.parse(await readFile(filePath, 'utf8')));

      if (fixture.variant !== variant) {
        throw new Error(`Fixture ${filePath} is stored under ${variant} but declares ${fixture.variant}.`);
      }

      fixtures.push(fixture);
    }
  }

  return fixtures;
}

export function createTokenBenchmarkReport(fixtures: TranscriptFixture[], fixtureRoot: string): TokenBenchmarkReport {
  return {
    generatedAt: new Date().toISOString(),
    fixtureRoot,
    fixtures: fixtures.map((fixture) => ({
      id: fixture.id,
      variant: fixture.variant,
      description: fixture.description
    })),
    summary: summarizeTokenUsage(fixtures),
    note: 'Token counts are deterministic local estimates for comparison only, not provider billing numbers.'
  };
}

export function renderMarkdownReport(report: TokenBenchmarkReport): string {
  const withoutBdd = report.summary.totals['without-bdd'];
  const withBdd = report.summary.totals['with-bdd'];
  const delta = report.summary.delta;

  return `# Complex Website BDD Token Benchmark

Generated: ${report.generatedAt}

${report.note}

| Variant | Fixtures | Messages | Characters | Estimated tokens |
| --- | ---: | ---: | ---: | ---: |
| Without BDD | ${withoutBdd.fixtureIds.length} | ${withoutBdd.messageCount} | ${withoutBdd.characterCount} | ${withoutBdd.estimatedTokenCount} |
| With BDD | ${withBdd.fixtureIds.length} | ${withBdd.messageCount} | ${withBdd.characterCount} | ${withBdd.estimatedTokenCount} |

| Comparison | Estimated token delta | Percentage delta |
| --- | ---: | ---: |
| With BDD vs without BDD | ${delta.estimatedTokenDelta} | ${delta.percentageDelta}% |

## Fixtures

${report.fixtures.map((fixture) => `- ${fixture.variant}: ${fixture.id} - ${fixture.description}`).join('\n')}
`;
}

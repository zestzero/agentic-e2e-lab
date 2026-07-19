import path from 'node:path';
import { runTokenBenchmark } from './benchmark.js';

const workspaceRoot = process.cwd();
const fixtureRoot = path.join(workspaceRoot, 'apps/token-benchmark/fixtures');
const outputDir = path.join(workspaceRoot, '.context/token-benchmark');

const report = await runTokenBenchmark({ fixtureRoot, outputDir });
const withoutBdd = report.summary.totals['without-bdd'].estimatedTokenCount;
const withBdd = report.summary.totals['with-bdd'].estimatedTokenCount;

console.log(`Token benchmark complete: without-bdd=${withoutBdd}, with-bdd=${withBdd}`);
console.log(`Reports written to ${path.relative(workspaceRoot, outputDir)}/latest.json and latest.md`);

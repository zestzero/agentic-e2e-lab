#!/usr/bin/env node
import path from 'node:path';
import { runDryRun, runPaidExperiment } from './experiment.js';

export interface CliArguments {
  dryRun: boolean;
  confirmSpend: boolean;
}

export function parseCliArguments(args: readonly string[]): CliArguments {
  const known = new Set(['--dry-run', '--confirm-spend']);
  const unknown = args.filter((argument) => !known.has(argument));
  if (unknown.length > 0) throw new Error(`Unknown argument(s): ${unknown.join(', ')}`);
  const dryRun = args.includes('--dry-run');
  const confirmSpend = args.includes('--confirm-spend');
  if (dryRun === confirmSpend) {
    throw new Error('Choose exactly one mode: --dry-run or --confirm-spend.');
  }
  return { dryRun, confirmSpend };
}

export async function main(args = process.argv.slice(2)): Promise<void> {
  const parsed = parseCliArguments(args);
  const workspaceRoot = process.cwd();
  const artifactRoot = path.join(workspaceRoot, '.context', 'agent-benchmark');
  if (parsed.dryRun) {
    await runDryRun({ workspaceRoot, artifactRoot });
    process.stdout.write(`Agent benchmark dry-run passed. Artifacts: ${artifactRoot}\n`);
    return;
  }
  const report = await runPaidExperiment({ workspaceRoot, artifactRoot });
  process.stdout.write(`Agent benchmark completed with verdict: ${report.summary.verdict}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}

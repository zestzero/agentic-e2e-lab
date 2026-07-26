import { lstat, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ProcessRunner } from './process.js';
import type { ComplianceResult } from './types.js';

function splitNulls(value: string): string[] {
  return value.split('\0').filter(Boolean);
}

export async function checkGeneratedSuitePolicy(
  repositoryRoot: string,
  generatedDirectory: string,
  runner: ProcessRunner
): Promise<ComplianceResult> {
  const diff = await runner.run('git', ['diff', '--name-only', '-z', 'HEAD'], {
    cwd: repositoryRoot,
    timeoutMs: 30_000
  });
  const untracked = await runner.run('git', ['ls-files', '--others', '--exclude-standard', '-z'], {
    cwd: repositoryRoot,
    timeoutMs: 30_000
  });
  if (diff.exitStatus !== 0 || untracked.exitStatus !== 0) {
    throw new Error(`Unable to inspect generated test changes: ${diff.stderr || untracked.stderr}`);
  }

  const changedPaths = [...new Set([...splitNulls(diff.stdout), ...splitNulls(untracked.stdout)])].sort();
  const prefix = `${generatedDirectory.replaceAll('\\', '/').replace(/\/$/, '')}/`;
  const unauthorizedPaths: string[] = [];
  const policyViolations: string[] = [];
  let generatedFileCount = 0;
  let generatedLineCount = 0;

  for (const changedPath of changedPaths) {
    const normalized = changedPath.replaceAll('\\', '/');
    const absolute = path.resolve(repositoryRoot, changedPath);
    const withinRoot = absolute.startsWith(`${path.resolve(repositoryRoot)}${path.sep}`);
    const allowedName = normalized.startsWith(prefix) && /\.spec\.tsx?$/.test(normalized);
    if (!withinRoot || !allowedName) {
      unauthorizedPaths.push(normalized);
      continue;
    }

    const stat = await lstat(absolute).catch(() => undefined);
    if (!stat?.isFile() || stat.isSymbolicLink()) {
      unauthorizedPaths.push(normalized);
      continue;
    }
    const source = await readFile(absolute, 'utf8');
    generatedFileCount += 1;
    generatedLineCount += source.length === 0 ? 0 : source.split(/\r?\n/).length;
    policyViolations.push(...findGeneratedTestPolicyViolations(normalized, source));
  }

  return {
    compliant: unauthorizedPaths.length === 0 && policyViolations.length === 0 && generatedFileCount > 0,
    changedPaths,
    unauthorizedPaths,
    policyViolations,
    generatedFileCount,
    generatedLineCount
  };
}

export function findGeneratedTestPolicyViolations(relativePath: string, source: string): string[] {
  const violations: string[] = [];
  const staticImports = [...source.matchAll(/(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g)];
  const dynamicImports = [...source.matchAll(/import\s*\(\s*['"]([^'"]+)['"]\s*\)/g)];
  for (const match of [...staticImports, ...dynamicImports]) {
    if (match[1] !== '@playwright/test' && !match[1].startsWith('@domain/')) {
      violations.push(`${relativePath}: forbidden import "${match[1]}"`);
    }
  }
  if (/\b(?:test|describe)\.(?:skip|fixme|only)\b/.test(source) || /\btest\.skip\s*\(/.test(source)) {
    violations.push(`${relativePath}: skipped, fixme, or focused tests are forbidden`);
  }
  if (
    /https?:\/\/|file:\/\//i.test(source) ||
    /\b(?:fetch|XMLHttpRequest)\s*\(/.test(source) ||
    /\b(?:page\.)?request\.(?:get|post|put|patch|delete|fetch|newContext)\s*\(/.test(source)
  ) {
    violations.push(`${relativePath}: external network access is forbidden`);
  }
  return violations;
}

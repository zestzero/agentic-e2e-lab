import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import type { CommandResult } from './types.js';

export interface RunCommandOptions {
  cwd: string;
  env?: NodeJS.ProcessEnv;
  stdin?: string;
  timeoutMs?: number;
}

export interface ProcessRunner {
  run(command: string, args: string[], options: RunCommandOptions): Promise<CommandResult>;
}

export class NodeProcessRunner implements ProcessRunner {
  async run(command: string, args: string[], options: RunCommandOptions): Promise<CommandResult> {
    const started = performance.now();
    return await new Promise<CommandResult>((resolve, reject) => {
      const child = spawn(command, args, {
        cwd: options.cwd,
        env: options.env ?? process.env,
        stdio: ['pipe', 'pipe', 'pipe']
      });
      let stdout = '';
      let stderr = '';
      let timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        child.kill('SIGTERM');
      }, options.timeoutMs ?? 15 * 60_000);

      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (chunk: string) => {
        stdout += chunk;
      });
      child.stderr.on('data', (chunk: string) => {
        stderr += chunk;
      });
      child.once('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });
      child.once('close', (exitStatus, signal) => {
        clearTimeout(timeout);
        resolve({
          command,
          args,
          exitStatus,
          ...(signal ? { signal } : {}),
          stdout,
          stderr,
          durationMs: Math.round(performance.now() - started),
          timedOut
        });
      });
      child.stdin.end(options.stdin);
    });
  }
}

export function conciseCommandOutput(result: CommandResult, maxLines = 20): string {
  const lines = `${result.stdout}\n${result.stderr}`
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter(Boolean);
  const selected = lines.slice(-maxLines).join('\n');
  return selected.length <= 4000 ? selected : selected.slice(-4000);
}

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ProcessRunner } from './process.js';
import type { CodexUsage, CommandResult } from './types.js';

export interface CodexTurnExecution {
  threadId: string;
  usage: CodexUsage;
  process: CommandResult;
}

export interface CodexAdapterOptions {
  executable?: string;
  model?: string;
  reasoningEffort?: string;
}

export class CodexJsonlAdapter {
  readonly executable: string;
  readonly model: string;
  readonly reasoningEffort: string;

  constructor(
    private readonly runner: ProcessRunner,
    options: CodexAdapterOptions = {}
  ) {
    this.executable = options.executable ?? 'codex';
    this.model = options.model ?? 'gpt-5.6-sol';
    this.reasoningEffort = options.reasoningEffort ?? 'medium';
  }

  async version(cwd: string): Promise<string> {
    const result = await this.runner.run(this.executable, ['--version'], { cwd, timeoutMs: 30_000 });
    if (result.exitStatus !== 0) throw new Error(`Unable to read Codex CLI version: ${result.stderr}`);
    return result.stdout.trim();
  }

  async preflight(cwd: string): Promise<string> {
    const version = await this.version(cwd);
    const login = await this.runner.run(this.executable, ['login', 'status'], { cwd, timeoutMs: 30_000 });
    if (login.exitStatus !== 0) {
      throw new Error(`Codex authentication preflight failed: ${login.stderr || login.stdout}`);
    }
    const help = await this.runner.run(this.executable, ['exec', '--help'], { cwd, timeoutMs: 30_000 });
    const requiredFlags = ['--json', '--ignore-user-config', '--sandbox', '--model'];
    const missingFlags = requiredFlags.filter((flag) => !help.stdout.includes(flag));
    if (help.exitStatus !== 0 || missingFlags.length > 0) {
      throw new Error(`Codex CLI preflight is missing required exec flags: ${missingFlags.join(', ')}`);
    }
    return version;
  }

  async start(prompt: string, repositoryRoot: string, artifactDirectory: string, turn: number): Promise<CodexTurnExecution> {
    const args = [
      'exec',
      '--json',
      '--ignore-user-config',
      '--ignore-rules',
      '--model',
      this.model,
      '--sandbox',
      'workspace-write',
      '--cd',
      repositoryRoot,
      '-c',
      `model_reasoning_effort="${this.reasoningEffort}"`,
      '-c',
      'approval_policy="never"',
      '-c',
      'sandbox_workspace_write.network_access=false',
      '-c',
      'shell_environment_policy.inherit="core"',
      '-c',
      'web_search="disabled"',
      '-'
    ];
    const result = await this.runner.run(this.executable, args, {
      cwd: repositoryRoot,
      stdin: prompt,
      timeoutMs: 30 * 60_000
    });
    await persistRawTurn(artifactDirectory, turn, result);
    return parseCodexTurn(result);
  }

  async resume(
    threadId: string,
    feedback: string,
    repositoryRoot: string,
    artifactDirectory: string,
    turn: number
  ): Promise<CodexTurnExecution> {
    const args = [
      'exec',
      'resume',
      '--json',
      '--ignore-user-config',
      '--ignore-rules',
      '--model',
      this.model,
      '-c',
      `model_reasoning_effort="${this.reasoningEffort}"`,
      '-c',
      'sandbox_mode="workspace-write"',
      '-c',
      'approval_policy="never"',
      '-c',
      'sandbox_workspace_write.network_access=false',
      '-c',
      'shell_environment_policy.inherit="core"',
      '-c',
      'web_search="disabled"',
      threadId,
      '-'
    ];
    const result = await this.runner.run(this.executable, args, {
      cwd: repositoryRoot,
      stdin: feedback,
      timeoutMs: 30 * 60_000
    });
    await persistRawTurn(artifactDirectory, turn, result);
    const parsed = parseCodexTurn(result, threadId);
    if (parsed.threadId !== threadId) throw new Error(`Codex resumed unexpected thread ${parsed.threadId}.`);
    return parsed;
  }
}

async function persistRawTurn(directory: string, turn: number, result: CommandResult): Promise<void> {
  await mkdir(directory, { recursive: true });
  await Promise.all([
    writeFile(path.join(directory, `turn-${turn}.jsonl`), result.stdout),
    writeFile(path.join(directory, `turn-${turn}.stderr.txt`), result.stderr)
  ]);
}

export function parseCodexTurn(result: CommandResult, expectedThreadId?: string): CodexTurnExecution {
  const events = result.stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line, index) => {
      try {
        return JSON.parse(line) as unknown;
      } catch {
        throw new Error(`Malformed Codex JSONL at line ${index + 1}.`);
      }
    });

  let threadId = expectedThreadId;
  let usage: CodexUsage | undefined;
  let failedEvent: string | undefined;
  for (const event of events) {
    if (!isRecord(event) || typeof event.type !== 'string') continue;
    if (event.type === 'thread.started' && typeof event.thread_id === 'string') threadId = event.thread_id;
    if (event.type === 'turn.completed') usage = parseUsage(event.usage);
    if (event.type === 'turn.failed' || event.type === 'error') failedEvent = event.type;
  }

  if (result.exitStatus !== 0 || result.timedOut || failedEvent) {
    throw new Error(
      `Codex turn failed (${failedEvent ?? (result.timedOut ? 'timeout' : `exit ${result.exitStatus}`)}): ${result.stderr.trim()}`
    );
  }
  if (!threadId) throw new Error('Codex JSONL did not include a thread.started event.');
  if (!usage) throw new Error('Codex JSONL did not include turn.completed usage.');

  return { threadId, usage, process: result };
}

function parseUsage(value: unknown): CodexUsage {
  if (!isRecord(value)) throw new Error('Codex turn.completed event has no usage object.');
  return {
    inputTokens: token(value.input_tokens, 'input_tokens'),
    cachedInputTokens: token(value.cached_input_tokens, 'cached_input_tokens'),
    outputTokens: token(value.output_tokens, 'output_tokens'),
    reasoningOutputTokens: token(value.reasoning_output_tokens, 'reasoning_output_tokens')
  };
}

function token(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Codex usage ${name} must be a non-negative integer.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

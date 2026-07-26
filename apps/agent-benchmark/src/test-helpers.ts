import type { ProcessRunner, RunCommandOptions } from './process.js';
import type { CommandResult } from './types.js';

export function commandResult(overrides: Partial<CommandResult> = {}): CommandResult {
  return {
    command: 'fake',
    args: [],
    exitStatus: 0,
    stdout: '',
    stderr: '',
    durationMs: 1,
    timedOut: false,
    ...overrides
  };
}

export class QueueProcessRunner implements ProcessRunner {
  readonly calls: Array<{ command: string; args: string[]; options: RunCommandOptions }> = [];

  constructor(private readonly results: CommandResult[]) {}

  async run(command: string, args: string[], options: RunCommandOptions): Promise<CommandResult> {
    this.calls.push({ command, args, options });
    const result = this.results.shift();
    if (!result) throw new Error(`Unexpected process call: ${command} ${args.join(' ')}`);
    return { ...result, command, args };
  }
}

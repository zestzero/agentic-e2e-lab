export type TokenBenchmarkVariant = 'with-bdd' | 'without-bdd';

export type TranscriptRole = 'system' | 'user' | 'assistant' | 'tool';

export interface TranscriptMessage {
  role: TranscriptRole;
  content: string;
  name?: string;
}

export interface TranscriptFixture {
  id: string;
  variant: TokenBenchmarkVariant;
  description: string;
  messages: TranscriptMessage[];
}

export interface TokenUsageVariantTotal {
  variant: TokenBenchmarkVariant;
  fixtureIds: string[];
  messageCount: number;
  characterCount: number;
  estimatedTokenCount: number;
}

export interface TokenUsageSummary {
  totals: Record<TokenBenchmarkVariant, TokenUsageVariantTotal>;
  delta: {
    baselineVariant: 'without-bdd';
    comparisonVariant: 'with-bdd';
    estimatedTokenDelta: number;
    percentageDelta: number;
  };
}

const validVariants = new Set<TokenBenchmarkVariant>(['with-bdd', 'without-bdd']);
const validRoles = new Set<TranscriptRole>(['system', 'user', 'assistant', 'tool']);

export function estimateTextTokens(text: string): number {
  const normalized = text.trim();

  if (normalized.length === 0) {
    return 0;
  }

  const tokenLikeSegments = normalized.match(/[A-Za-z0-9_]+|[^\sA-Za-z0-9_]/g) ?? [];
  return tokenLikeSegments.length;
}

export function estimateTranscriptTokens(messages: TranscriptMessage[]): number {
  return messages.reduce((total, message) => {
    const roleOverhead = 4;
    const nameTokens = message.name ? estimateTextTokens(message.name) + 1 : 0;
    return total + roleOverhead + estimateTextTokens(message.role) + nameTokens + estimateTextTokens(message.content);
  }, 0);
}

export function countTranscriptCharacters(messages: TranscriptMessage[]): number {
  return messages.reduce((total, message) => total + message.role.length + (message.name?.length ?? 0) + message.content.length, 0);
}

export function validateTranscriptFixture(value: unknown): TranscriptFixture {
  if (!isRecord(value)) {
    throw new Error('Transcript fixture must be an object.');
  }

  const { id, variant, description, messages } = value;

  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new Error('Transcript fixture requires a non-empty id.');
  }

  if (typeof variant !== 'string' || !validVariants.has(variant as TokenBenchmarkVariant)) {
    throw new Error(`Transcript fixture ${id} has an invalid variant.`);
  }

  if (typeof description !== 'string' || description.trim().length === 0) {
    throw new Error(`Transcript fixture ${id} requires a non-empty description.`);
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error(`Transcript fixture ${id} requires at least one message.`);
  }

  const parsedMessages = messages.map((message, index) => validateTranscriptMessage(message, id, index));

  return {
    id,
    variant: variant as TokenBenchmarkVariant,
    description,
    messages: parsedMessages
  };
}

export function summarizeTokenUsage(fixtures: TranscriptFixture[]): TokenUsageSummary {
  const totals: TokenUsageSummary['totals'] = {
    'with-bdd': emptyVariantTotal('with-bdd'),
    'without-bdd': emptyVariantTotal('without-bdd')
  };

  for (const fixture of fixtures) {
    const total = totals[fixture.variant];
    total.fixtureIds.push(fixture.id);
    total.messageCount += fixture.messages.length;
    total.characterCount += countTranscriptCharacters(fixture.messages);
    total.estimatedTokenCount += estimateTranscriptTokens(fixture.messages);
  }

  for (const variant of validVariants) {
    if (totals[variant].fixtureIds.length === 0) {
      throw new Error(`Missing transcript fixture for variant ${variant}.`);
    }
  }

  const baselineTokens = totals['without-bdd'].estimatedTokenCount;
  const comparisonTokens = totals['with-bdd'].estimatedTokenCount;
  const estimatedTokenDelta = comparisonTokens - baselineTokens;
  const percentageDelta = baselineTokens === 0 ? 0 : Number(((estimatedTokenDelta / baselineTokens) * 100).toFixed(2));

  return {
    totals,
    delta: {
      baselineVariant: 'without-bdd',
      comparisonVariant: 'with-bdd',
      estimatedTokenDelta,
      percentageDelta
    }
  };
}

function emptyVariantTotal(variant: TokenBenchmarkVariant): TokenUsageVariantTotal {
  return {
    variant,
    fixtureIds: [],
    messageCount: 0,
    characterCount: 0,
    estimatedTokenCount: 0
  };
}

function validateTranscriptMessage(value: unknown, fixtureId: string, index: number): TranscriptMessage {
  if (!isRecord(value)) {
    throw new Error(`Message ${index} in fixture ${fixtureId} must be an object.`);
  }

  const { role, content, name } = value;

  if (typeof role !== 'string' || !validRoles.has(role as TranscriptRole)) {
    throw new Error(`Message ${index} in fixture ${fixtureId} has an invalid role.`);
  }

  if (typeof content !== 'string') {
    throw new Error(`Message ${index} in fixture ${fixtureId} requires string content.`);
  }

  if (name !== undefined && typeof name !== 'string') {
    throw new Error(`Message ${index} in fixture ${fixtureId} has a non-string name.`);
  }

  return {
    role: role as TranscriptRole,
    content,
    ...(name === undefined ? {} : { name })
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

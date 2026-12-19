import { z } from 'zod';
import type { ModelFinding } from '../core/types.js';
import { ModelFindingListSchema } from '../core/modelSchema.js';

const responseSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), provider: z.string(), findings: ModelFindingListSchema }).strict(),
  z.object({
    ok: z.literal(false),
    code: z.enum([
      'DISABLED',
      'RATE_LIMITED',
      'AI_AUTH',
      'AI_MODEL',
      'AI_REQUEST',
      'AI_QUOTA',
      'AI_TRUNCATED',
      'AI_JSON',
      'AI_SCHEMA',
      'UPSTREAM',
      'TIMEOUT',
      'INVALID_OUTPUT',
    ]),
  }).strict(),
]);

type AiFailureCode =
  | 'DISABLED'
  | 'RATE_LIMITED'
  | 'AI_AUTH'
  | 'AI_MODEL'
  | 'AI_REQUEST'
  | 'AI_QUOTA'
  | 'AI_TRUNCATED'
  | 'AI_JSON'
  | 'AI_SCHEMA'
  | 'UPSTREAM'
  | 'TIMEOUT'
  | 'INVALID_OUTPUT';

export async function requestAiFindings(
  text: string,
  options: { signal: AbortSignal; timeoutMs: number },
): Promise<{ candidates: ModelFinding[] | null; failureCode: AiFailureCode | null }> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  options.signal.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs);
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });
    if (!response.ok) return { candidates: null, failureCode: 'UPSTREAM' };
    let decoded: unknown;
    try {
      decoded = await response.json();
    } catch {
      return { candidates: null, failureCode: 'INVALID_OUTPUT' };
    }
    const result = responseSchema.safeParse(decoded);
    if (!result.success) return { candidates: null, failureCode: 'INVALID_OUTPUT' };
    if (!result.data.ok) {
      return { candidates: null, failureCode: result.data.code };
    }
    return { candidates: result.data.findings, failureCode: null };
  } catch {
    return {
      candidates: null,
      failureCode: controller.signal.aborted ? 'TIMEOUT' : 'UPSTREAM',
    };
  } finally {
    clearTimeout(timeout);
    options.signal.removeEventListener('abort', abort);
  }
}

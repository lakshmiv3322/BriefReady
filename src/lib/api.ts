import { z } from 'zod';
import type { ModelFinding } from '../core/types.js';

const candidateSchema = z.object({
  status: z.enum(['confirmed', 'unclear', 'missing']),
  category: z.enum(['project', 'deliverable', 'feature', 'constraint', 'date', 'budget', 'responsibility', 'audience', 'style', 'scope', 'other']),
  decision: z.enum(['scope_pages', 'core_features', 'deadline', 'content_owner', 'definition_of_done', 'budget', 'revisions', 'design_direction', 'brand_assets', 'platform_tech', 'hosting_domain', 'payments', 'audience', 'approver', 'post_launch', 'other']).nullable(),
  label: z.string(),
  quote: z.string().nullable(),
  reason: z.string(),
  question: z.string().nullable(),
}).strict();

const responseSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), provider: z.string(), findings: z.array(candidateSchema).max(25) }).strict(),
  z.object({ ok: z.literal(false), code: z.enum(['DISABLED', 'RATE_LIMITED', 'UPSTREAM', 'TIMEOUT', 'INVALID_OUTPUT']) }).strict(),
]);

export async function requestAiFindings(
  text: string,
  options: { signal: AbortSignal; timeoutMs: number },
): Promise<{ candidates: ModelFinding[] | null; disabled: boolean }> {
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
    if (!response.ok) return { candidates: null, disabled: false };
    const decoded: unknown = await response.json();
    const result = responseSchema.safeParse(decoded);
    if (!result.success) return { candidates: null, disabled: false };
    if (!result.data.ok) {
      return { candidates: null, disabled: result.data.code === 'DISABLED' };
    }
    return { candidates: result.data.findings, disabled: false };
  } catch {
    return { candidates: null, disabled: false };
  } finally {
    clearTimeout(timeout);
    options.signal.removeEventListener('abort', abort);
  }
}

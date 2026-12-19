import { z } from 'zod';
import type { ModelFinding } from '../core/types.js';

const candidateSchema = z.object({
  status: z.enum(['confirmed', 'unclear', 'missing']),
  category: z.enum(['project', 'deliverable', 'feature', 'constraint', 'date', 'budget', 'responsibility', 'audience', 'style', 'scope', 'other']),
  decision: z.enum([
    'scope_pages', 'core_features', 'deadline', 'content_owner', 'definition_of_done',
    'budget', 'revisions', 'design_direction', 'brand_assets', 'platform_tech', 'hosting_domain',
    'payments', 'audience', 'approver', 'post_launch', 'page_sitemap', 'cms_editing',
    'lead_handling', 'seo_basics', 'content_migration', 'analytics', 'catalogue',
    'payment_gateway', 'shipping', 'tax_invoicing', 'returns_policy', 'order_notifications',
    'inventory_management', 'platforms', 'accounts_login', 'backend_api', 'push_notifications',
    'store_accounts', 'offline_needs', 'concept_count', 'file_formats', 'usage_rights',
    'brand_guidelines', 'naming_tagline', 'inspiration', 'video_duration', 'video_format',
    'script_voiceover', 'music_license', 'footage', 'subtitles', 'word_count',
    'research_sources', 'seo_keywords', 'publishing_format', 'ownership_credit', 'data_sources',
    'refresh_frequency', 'users_roles', 'export_sharing', 'filters', 'other',
  ]).nullable(),
  label: z.string(),
  quote: z.string().nullable(),
  reason: z.string(),
  question: z.string().nullable(),
}).strict();

const responseSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), provider: z.string(), findings: z.array(candidateSchema).max(25) }).strict(),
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

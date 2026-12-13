import { buildPrompt } from './prompt.js';
import { getProvider } from './providers/index.js';
import { checkRateLimit } from './rateLimit.js';
import { ModelOutputSchema, RequestSchema } from './schema.js';

export interface HandlerOptions {
  method: string;
  body: unknown;
  ip: string;
  env: Record<string, string | undefined>;
}

export interface HandlerResult {
  status: number;
  json: unknown;
  headers: Record<string, string>;
}

export async function handleAnalyze(options: HandlerOptions): Promise<HandlerResult> {
  const headers = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
  if (options.method.toUpperCase() !== 'POST') {
    return { status: 405, json: { ok: false, code: 'METHOD_NOT_ALLOWED' }, headers };
  }
  const parsed = RequestSchema.safeParse(options.body);
  if (!parsed.success) {
    return { status: 400, json: { ok: false, code: 'INVALID_INPUT' }, headers };
  }
  if (!checkRateLimit(options.ip)) {
    return { status: 200, json: { ok: false, code: 'RATE_LIMITED' }, headers };
  }
  const provider = getProvider(options.env);
  if (!provider) {
    return { status: 200, json: { ok: false, code: 'DISABLED' }, headers };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const prompt = buildPrompt(parsed.data.text);
    const raw = await provider({ system: prompt.system, user: prompt.user, signal: controller.signal });
    if (controller.signal.aborted) {
      return { status: 200, json: { ok: false, code: 'TIMEOUT' }, headers };
    }
    const cleaned = raw.trim().replace(/^```(?:json)?\s*/iu, '').replace(/\s*```$/u, '');
    let decoded: unknown;
    try {
      decoded = JSON.parse(cleaned);
    } catch {
      return { status: 200, json: { ok: false, code: 'INVALID_OUTPUT' }, headers };
    }
    const output = ModelOutputSchema.safeParse(decoded);
    if (!output.success) {
      return { status: 200, json: { ok: false, code: 'INVALID_OUTPUT' }, headers };
    }
    return {
      status: 200,
      json: { ok: true, provider: options.env.AI_PROVIDER ?? 'unknown', findings: output.data.findings },
      headers,
    };
  } catch (error) {
    if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
      return { status: 200, json: { ok: false, code: 'TIMEOUT' }, headers };
    }
    const message = error instanceof Error ? error.message : '';
    return {
      status: 200,
      json: { ok: false, code: message === 'UPSTREAM' ? 'UPSTREAM' : 'INVALID_OUTPUT' },
      headers,
    };
  } finally {
    clearTimeout(timeout);
  }
}

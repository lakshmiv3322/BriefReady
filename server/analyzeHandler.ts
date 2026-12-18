import { buildPrompt } from './prompt.js';
import { getProvider, ProviderRequestError } from './providers/index.js';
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

function extractJsonObject(raw: string): string | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/iu);
  const text = (fenced?.[1] ?? raw).trim();
  const objectStart = text.indexOf('{');
  if (objectStart < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = objectStart; index < text.length; index += 1) {
    const character = text[index];
    if (character === undefined) continue;
    if (inString) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') inString = true;
    else if (character === '{') depth += 1;
    else if (character === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(objectStart, index + 1);
    }
  }
  return null;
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
  const timeout = setTimeout(() => controller.abort(), 25_000);
  try {
    const prompt = buildPrompt(parsed.data.text);
    const raw = await provider({ system: prompt.system, user: prompt.user, signal: controller.signal });
    if (controller.signal.aborted) {
      return { status: 200, json: { ok: false, code: 'TIMEOUT' }, headers };
    }
    const cleaned = extractJsonObject(raw);
    if (cleaned === null) {
      return { status: 200, json: { ok: false, code: 'AI_JSON' }, headers };
    }
    let decoded: unknown;
    try {
      decoded = JSON.parse(cleaned);
    } catch {
      return { status: 200, json: { ok: false, code: 'AI_JSON' }, headers };
    }
    const output = ModelOutputSchema.safeParse(decoded);
    if (!output.success) {
      return { status: 200, json: { ok: false, code: 'AI_SCHEMA' }, headers };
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
    const code = error instanceof ProviderRequestError ? error.code : 'UPSTREAM';
    return {
      status: 200,
      json: { ok: false, code },
      headers,
    };
  } finally {
    clearTimeout(timeout);
  }
}

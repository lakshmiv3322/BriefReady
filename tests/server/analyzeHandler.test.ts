import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAnalyze } from '../../server/analyzeHandler.js';

const requestText = 'Build a website for a clinic';
const apiKey = 'test-secret-key';
const candidate = {
  status: 'confirmed',
  category: 'project',
  decision: null,
  label: 'Website',
  quote: 'website',
  reason: 'It names a website.',
  question: null,
};

function openAiResponse(content: string, ok = true): Response {
  return new Response(JSON.stringify({
    choices: [{ message: { content } }],
  }), { status: ok ? 200 : 500 });
}

function enabledOptions(ip: string) {
  return {
    method: 'POST',
    body: { text: requestText },
    ip,
    env: { AI_PROVIDER: 'openai', AI_API_KEY: apiKey, AI_MODEL: 'test-model' },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('handleAnalyze', () => {
  it('returns disabled with HTTP 200 and strips unknown request keys', async () => {
    const result = await handleAnalyze({
      method: 'POST',
      body: { text: requestText, extra: true },
      ip: 'test-disabled',
      env: { AI_PROVIDER: 'none' },
    });
    expect(result.status).toBe(200);
    expect(result.json).toEqual({ ok: false, code: 'DISABLED' });
    expect(result.headers['Cache-Control']).toBe('no-store');
  });

  it('rejects a bad method and malformed or oversized bodies', async () => {
    expect((await handleAnalyze({ method: 'GET', body: {}, ip: 'bad-method', env: {} })).status).toBe(405);
    expect((await handleAnalyze({ method: 'POST', body: {}, ip: 'bad-body', env: {} })).status).toBe(400);
    expect((await handleAnalyze({
      method: 'POST',
      body: { text: 'x'.repeat(8001) },
      ip: 'too-long',
      env: {},
    })).json).toEqual({ ok: false, code: 'INVALID_INPUT' });
  });

  it('trips the courtesy rate limit on request 21', async () => {
    let response: Awaited<ReturnType<typeof handleAnalyze>> | null = null;
    for (let index = 0; index < 21; index += 1) {
      response = await handleAnalyze({
        method: 'POST',
        body: { text: requestText },
        ip: 'rate-limit-test',
        env: { AI_PROVIDER: 'none' },
      });
    }
    expect(response?.json).toEqual({ ok: false, code: 'RATE_LIMITED' });
  });

  it('extracts JSON from fences or surrounding prose and strips extra keys', async () => {
    const payload = JSON.stringify({ findings: [{ ...candidate, unexpected: 'stripped' }], other: 'stripped' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(openAiResponse(`Here is the result:\n\`\`\`json\n${payload}\n\`\`\`\nDone.`)));
    const result = await handleAnalyze(enabledOptions('fenced-json'));
    expect(result.status).toBe(200);
    expect(result.json).toEqual({ ok: true, provider: 'openai', findings: [candidate] });
  });

  it('accepts omitted nullable fields and braces inside quoted strings', async () => {
    const candidateWithOmittedNulls = {
      status: 'confirmed',
      category: 'project',
      label: 'Website',
      quote: 'website',
      reason: 'The request includes {a website}.',
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(openAiResponse(
      `Gemini response: ${JSON.stringify({ findings: [candidateWithOmittedNulls] })}`,
    )));
    const result = await handleAnalyze(enabledOptions('omitted-null-fields'));
    expect(result.json).toEqual({
      ok: true,
      provider: 'openai',
      findings: [{
        ...candidateWithOmittedNulls,
        decision: null,
        question: null,
      }],
    });
  });

  it('distinguishes malformed JSON from schema violations without leaking secrets', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(openAiResponse('not JSON')));
    const invalidJson = await handleAnalyze(enabledOptions('invalid-json'));
    expect(invalidJson.json).toEqual({ ok: false, code: 'AI_JSON' });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(openAiResponse(JSON.stringify({
      findings: [{ ...candidate, status: 'invented' }],
    }))));
    const invalidSchema = await handleAnalyze(enabledOptions('invalid-schema'));
    expect(invalidSchema.json).toEqual({ ok: false, code: 'AI_SCHEMA' });
    expect(JSON.stringify([invalidJson.json, invalidSchema.json])).not.toContain(apiKey);
    expect(JSON.stringify([invalidJson.json, invalidSchema.json])).not.toContain(requestText);
  });

  it('classifies provider failures without exposing upstream response content', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(apiKey + requestText, { status: 500 })));
    const result = await handleAnalyze(enabledOptions('upstream-error'));
    expect(result.json).toEqual({ ok: false, code: 'UPSTREAM' });
    expect(JSON.stringify(result.json)).not.toContain(apiKey);
    expect(JSON.stringify(result.json)).not.toContain(requestText);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(apiKey + requestText, { status: 401 })));
    const denied = await handleAnalyze(enabledOptions('auth-error'));
    expect(denied.json).toEqual({ ok: false, code: 'AI_AUTH' });
    expect(JSON.stringify(denied.json)).not.toContain(apiKey);
    expect(JSON.stringify(denied.json)).not.toContain(requestText);
  });

  it('returns TIMEOUT when the provider ignores its deadline', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }),
    ));
    const pending = handleAnalyze(enabledOptions('timeout'));
    await vi.advanceTimersByTimeAsync(25_000);
    expect((await pending).json).toEqual({ ok: false, code: 'TIMEOUT' });
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { getProvider, type ModelCaller } from '../../server/providers/index.js';

const system = 'trusted system';
const user = '<request>Build a website</request>';

function requireProvider(env: Record<string, string | undefined>): ModelCaller {
  const provider = getProvider(env);
  if (!provider) throw new Error('Expected configured provider');
  return provider;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('model providers', () => {
  it('uses the Gemini generateContent endpoint and JSON response mode', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: '{"findings":[]}' }] }, finishReason: 'STOP' }],
    })));
    vi.stubGlobal('fetch', fetchMock);
    const provider = requireProvider({
      AI_PROVIDER: 'gemini',
      AI_API_KEY: 'test-key',
      AI_MODEL: 'gemini-test',
    });

    await expect(provider({ system, user, signal: new AbortController().signal })).resolves.toBe('{"findings":[]}');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': 'test-key' },
        body: expect.stringContaining('"responseMimeType":"application/json"'),
      }),
    );
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    const body = JSON.parse(String(request?.body)) as Record<string, unknown>;
    expect(body).toHaveProperty('systemInstruction');
    expect(body).toHaveProperty('contents');
    expect(JSON.stringify(body)).toContain('"maxOutputTokens":4096');
  });

  it('reports Gemini output truncated at the token limit', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: '{"findings":' }] }, finishReason: 'MAX_TOKENS' }],
    }))));
    const provider = requireProvider({
      AI_PROVIDER: 'gemini',
      AI_API_KEY: 'test-key',
      AI_MODEL: 'gemini-test',
    });
    await expect(provider({ system, user, signal: new AbortController().signal }))
      .rejects.toMatchObject({ name: 'ProviderRequestError', code: 'AI_TRUNCATED' });
  });

  it('uses the configurable OpenAI-compatible endpoint and auth header', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: '{"findings":[]}' } }],
    })));
    vi.stubGlobal('fetch', fetchMock);
    const provider = requireProvider({
      AI_PROVIDER: 'openai',
      AI_API_KEY: 'test-key',
      AI_MODEL: 'model-test',
      AI_BASE_URL: 'https://example.test/v1/',
    });

    await expect(provider({ system, user, signal: new AbortController().signal })).resolves.toBe('{"findings":[]}');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.test/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-key' },
        body: expect.stringContaining('"response_format":{"type":"json_object"}'),
      }),
    );
  });

  it('uses the Anthropic messages endpoint and required headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      content: [{ text: '{"findings":[]}' }],
    })));
    vi.stubGlobal('fetch', fetchMock);
    const provider = requireProvider({
      AI_PROVIDER: 'anthropic',
      AI_API_KEY: 'test-key',
      AI_MODEL: 'claude-test',
    });

    await expect(provider({ system, user, signal: new AbortController().signal })).resolves.toBe('{"findings":[]}');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'test-key',
          'anthropic-version': '2023-06-01',
        },
        body: expect.stringContaining('"max_tokens":1500'),
      }),
    );
  });

  it('disables when provider credentials or model are absent', () => {
    expect(getProvider({ AI_PROVIDER: 'none' })).toBeNull();
    expect(getProvider({ AI_PROVIDER: 'openai', AI_API_KEY: 'key' })).toBeNull();
  });

  it.each([
    [401, 'AI_AUTH'],
    [403, 'AI_AUTH'],
    [404, 'AI_MODEL'],
    [400, 'AI_REQUEST'],
    [429, 'AI_QUOTA'],
    [503, 'UPSTREAM'],
  ] as const)('classifies provider HTTP %i without reading its error body', async (status, code) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('private provider response', { status }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = requireProvider({
      AI_PROVIDER: 'gemini',
      AI_API_KEY: 'test-key',
      AI_MODEL: 'gemini-test',
    });

    await expect(provider({ system, user, signal: new AbortController().signal }))
      .rejects.toMatchObject({ name: 'ProviderRequestError', code });
  });
});

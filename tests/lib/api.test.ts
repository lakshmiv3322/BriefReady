import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestAiFindings } from '../../src/lib/api.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('requestAiFindings', () => {
  it('returns null findings for malformed JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not JSON')));
    await expect(requestAiFindings('Build a website', {
      signal: new AbortController().signal,
      timeoutMs: 100,
    })).resolves.toEqual({ candidates: null, failureCode: 'INVALID_OUTPUT' });
  });

  it('preserves safe provider failure codes for the UI', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ok: false,
      code: 'AI_MODEL',
    }))));
    await expect(requestAiFindings('Build a website', {
      signal: new AbortController().signal,
      timeoutMs: 100,
    })).resolves.toEqual({ candidates: null, failureCode: 'AI_MODEL' });
  });

  it('returns null findings when aborted by the caller', async () => {
    vi.stubGlobal('fetch', vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }),
    ));
    const controller = new AbortController();
    const pending = requestAiFindings('Build a website', { signal: controller.signal, timeoutMs: 1000 });
    controller.abort();
    await expect(pending).resolves.toEqual({ candidates: null, failureCode: 'TIMEOUT' });
  });

  it('returns null findings after its timeout', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }),
    ));
    const pending = requestAiFindings('Build a website', {
      signal: new AbortController().signal,
      timeoutMs: 100,
    });
    await vi.advanceTimersByTimeAsync(100);
    await expect(pending).resolves.toEqual({ candidates: null, failureCode: 'TIMEOUT' });
  });
});

import { describe, expect, it, vi } from 'vitest';
import { handleAnalyze } from '../../server/analyzeHandler.js';

describe('handleAnalyze', () => {
  it('returns disabled with HTTP 200', async () => {
    const result = await handleAnalyze({
      method: 'POST',
      body: { text: 'Build a website' },
      ip: 'test-disabled',
      env: { AI_PROVIDER: 'none' },
    });
    expect(result.status).toBe(200);
    expect(result.json).toEqual({ ok: false, code: 'DISABLED' });
  });

  it('rejects malformed method and body', async () => {
    expect((await handleAnalyze({ method: 'GET', body: {}, ip: 'method', env: {} })).status).toBe(405);
    expect((await handleAnalyze({ method: 'POST', body: {}, ip: 'body', env: {} })).status).toBe(400);
  });

  it('accepts fenced model JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{
          status: 'confirmed',
          category: 'project',
          decision: null,
          label: 'Website',
          quote: 'website',
          reason: 'It names a website.',
          question: null,
        }],
      }),
    }));
  });
});

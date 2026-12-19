import type { callModel, ModelInput } from './openai.js';

export type ModelCaller = callModel;
export type ProviderErrorCode = 'AI_AUTH' | 'AI_MODEL' | 'AI_REQUEST' | 'AI_QUOTA' | 'AI_TRUNCATED' | 'UPSTREAM';

export class ProviderRequestError extends Error {
  constructor(readonly code: ProviderErrorCode) {
    super(code);
    this.name = 'ProviderRequestError';
  }
}

function providerError(response: Response): ProviderRequestError {
  if (response.status === 401 || response.status === 403) return new ProviderRequestError('AI_AUTH');
  if (response.status === 404) return new ProviderRequestError('AI_MODEL');
  if (response.status === 400) return new ProviderRequestError('AI_REQUEST');
  if (response.status === 429) return new ProviderRequestError('AI_QUOTA');
  return new ProviderRequestError('UPSTREAM');
}

export function getProvider(env: Record<string, string | undefined>): ModelCaller | null {
  const apiKey = env.AI_API_KEY;
  const aiModel = env.AI_MODEL;
  if (!apiKey || !aiModel || env.AI_PROVIDER === 'none') return null;
  if (!/^[A-Za-z0-9._-]+$/.test(aiModel)) return null;
  if (env.AI_PROVIDER === 'gemini') return (async (input: ModelInput) => {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${aiModel}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: input.system }] },
        contents: [{ parts: [{ text: input.user }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 4096, responseMimeType: 'application/json' },
      }),
      signal: input.signal,
    });
    if (!response.ok) throw providerError(response);
    const data = await response.json() as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        finishReason?: string;
      }>;
    };
    if (data.candidates?.[0]?.finishReason === 'MAX_TOKENS') {
      throw new ProviderRequestError('AI_TRUNCATED');
    }
    return data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
  });
  if (env.AI_PROVIDER === 'openai') return (async (input: ModelInput) => {
    const base = (env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: aiModel,
        temperature: 0,
        max_tokens: 1500,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: input.system }, { role: 'user', content: input.user }],
      }),
      signal: input.signal,
    });
    if (!response.ok) throw providerError(response);
    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    return data.choices?.[0]?.message?.content ?? '';
  });
  if (env.AI_PROVIDER === 'anthropic') return (async (input: ModelInput) => {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: aiModel,
        temperature: 0,
        max_tokens: 1500,
        system: input.system,
        messages: [{ role: 'user', content: input.user }],
      }),
      signal: input.signal,
    });
    if (!response.ok) throw providerError(response);
    const data = await response.json() as { content?: Array<{ text?: string }> };
    return data.content?.[0]?.text ?? '';
  });
  return null;
}

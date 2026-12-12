import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleAnalyze } from '../server/analyzeHandler.js';

export default async function analyze(request: VercelRequest, response: VercelResponse) {
  const forwarded = request.headers['x-forwarded-for'];
  const ip = Array.isArray(forwarded)
    ? forwarded[0] ?? 'unknown'
    : forwarded?.split(',')[0]?.trim() || 'unknown';
  const result = await handleAnalyze({
    method: request.method ?? 'GET',
    body: request.body,
    ip,
    env: process.env,
  });
  response.setHeader('Cache-Control', 'no-store');
  response.status(result.status).json(result.json);
}

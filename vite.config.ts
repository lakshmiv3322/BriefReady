import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import type { PreviewServer, ViteDevServer } from 'vite';
import { defineConfig } from 'vitest/config';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleAnalyze } from './server/analyzeHandler.js';

function registerAnalyzeApi(server: ViteDevServer | PreviewServer, mode: string) {
  server.middlewares.use(
    '/api/analyze',
    (request: IncomingMessage, response: ServerResponse, next) => {
      if (request.method !== 'POST') {
        response.statusCode = 405;
        response.setHeader('Content-Type', 'application/json');
        response.end(JSON.stringify({ ok: false, code: 'METHOD_NOT_ALLOWED' }));
        return;
      }
      let bodyText = '';
      let oversized = false;
      request.setEncoding('utf8');
      request.on('data', (chunk: string) => {
        bodyText += chunk;
        if (bodyText.length > 16_000) {
          oversized = true;
          bodyText = '';
        }
      });
      request.on('end', () => {
        if (oversized) {
          response.statusCode = 413;
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify({ ok: false, code: 'REQUEST_TOO_LARGE' }));
          return;
        }
        let body: unknown;
        try {
          body = JSON.parse(bodyText);
        } catch {
          body = null;
        }
        const forwarded = request.headers['x-forwarded-for'];
        const ip =
          typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() || 'unknown' : 'unknown';
        const env = loadEnv(mode, process.cwd(), '');
        void handleAnalyze({ method: 'POST', body, ip, env })
          .then((result) => {
            response.statusCode = result.status;
            for (const [name, value] of Object.entries(result.headers)) {
              response.setHeader(name, value);
            }
            response.end(JSON.stringify(result.json));
          })
          .catch(() => next());
      });
    },
  );
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: 'briefready-api',
      configureServer(server) {
        registerAnalyzeApi(server, mode);
      },
      configurePreviewServer(server) {
        registerAnalyzeApi(server, mode);
      },
    },
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
}));

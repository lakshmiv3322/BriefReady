# Security

## Reporting a vulnerability

Please report suspected vulnerabilities privately through a GitHub Security Advisory for `lakshmiv3322/BriefReady`, or contact the repository maintainers through GitHub. Include reproduction steps and affected routes or components. Do not publish a vulnerability or secret in a public issue before it has been assessed.

Please redact request text and credentials from reports. If a credential may be exposed, rotate it immediately rather than adding it to the repository or issue.

## Data boundary

BriefReady does not intentionally store request or reply text in local storage, session storage, cookies or a database. Guest state remains in browser memory. `.briefready.json` export/import is an explicit user action: the browser downloads or reads a local file, and the app validates imported JSON with Zod.

Optional AI analysis is enabled only through configured deployment credentials. The same-origin `/api/analyze` endpoint may send request text to the configured server-side model provider. Provider retention and processing terms apply and may differ from BriefReady. AI secrets belong only in server/deployment environment variables and must never use a `VITE_` prefix.

## CSP

`vercel.json` serves a strict CSP: `font-src 'self' data:`, `script-src 'self'`, and `connect-src 'self'`. The app does not load Google Fonts, external CDNs, scripts, iframes, WebGL or Three.js.

## Repository hygiene

Do not commit `.env` files or API keys. Run `npm audit --omit=dev`, `npm run verify:docs`, `npm run check`, and `npm run test:e2e` before release verification.

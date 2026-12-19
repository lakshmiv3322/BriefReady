# BriefReady architecture

## Data flow

```mermaid
flowchart TD
  Input[Input screen] --> Sanitize[Sanitize and validate]
  Sanitize --> Rules[Browser rules engine]
  Rules --> Findings[Evidence-backed findings]
  Findings --> AIChoice{AI check enabled}
  AIChoice -->|No| Review[Review and editor]
  AIChoice -->|Yes| ClientAPI[Same-origin API request]
  ClientAPI --> Handler[Shared analyze handler]
  Handler --> Config{Provider configured}
  Config -->|No| Fallback[Disabled response]
  Config -->|Yes| Provider[Configured model provider]
  Provider --> Candidate[Schema-validated candidates]
  Candidate --> Trust[Client-side quote and overlap checks]
  Fallback --> Review
  Trust --> Review
  Review --> Brief[Editable brief and checklist]
  Review --> Questions[Prioritised client questions]
  Brief --> Export[Copy or download]
  Questions --> Export
```

1. `src/components/InputScreen.tsx` accepts one request, provides four quick-test cards, the AI toggle, and length feedback.
2. `src/core/analyze.ts` sanitises and validates the input, then invokes pure TypeScript stages in `src/core/`.
3. If the AI check is enabled, `src/lib/api.ts` posts the text to the same-origin `/api/analyze`. The server validates the request, checks its best-effort rate limit, selects an environment-configured provider, and validates returned candidate JSON.
4. `src/core/merge.ts` locates exact quotes in the request and filters model candidates before the UI uses them. If AI is disabled or fails, the rules result remains available.
5. `src/components/ResultsScreen.tsx`, `BriefPanel.tsx`, `QuestionsPanel.tsx`, and the Alignment Pack, Expectation Gap, Kickoff Readiness, and Scope Risks components present the review and follow-up tools.
6. Serializers and browser helpers copy or download the user's edited content. The app does not contact a client.
7. Source documents and finding lifecycle state track request/reply evidence. Accepted reply proposals may resolve or supersede findings without losing history.
8. Playbooks add project-domain missing decisions and questions, while manual overrides recompute them without creating unquoted facts.

## Module responsibilities

| Area                                                                            | Responsibilities                                                                               |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `src/core/types.ts`, `constants.ts`, `text.ts`, `quotes.ts`                     | Domain contracts, limits, sanitisation, sentence spans, quote location, and finding validation |
| `src/core/vague.ts`, `extract.ts`, `decisions.ts`, `questions.ts`, `analyze.ts` | Rule-driven findings, missing decisions, question ranking, stable analysis output              |
| `src/core/merge.ts`                                                             | Client-side validation and conservative merge of optional model candidates                     |
| `src/core/brief.ts`, `serialize.ts`                                             | Confirmed-only initial brief/checklist and export formats                                      |
| `src/core/playbooks/`, `reply.ts`, `values.ts`, `briefDiff.ts`, `evidence.ts` | Project playbooks, reply proposals, value normalizers, brief diffs and evidence auditing |
| `src/hooks/`                                                                    | Reducer state for the input flow and editable brief                                            |
| `src/components/`                                                               | Accessible React input, review, brief, question, and app-shell UI                              |
| `src/lib/`                                                                      | Same-origin API request, clipboard, and download helpers                                       |
| `api/analyze.ts`                                                                | Thin Vercel function wrapper                                                                   |
| `server/`                                                                       | Framework-independent handler, schemas, prompt, rate limit, and provider selection             |
| `vite.config.ts`                                                                | Vite dev/preview middleware using the shared analyze handler; Vitest setup                     |

## Trust layers

### Rules

- The baseline runs in the browser and does not require an AI provider.
- Input is normalised and checked against the 12–8,000 character limit.
- Confirmed and unclear findings carry exact original-text quotes and offsets; missing findings have no quote.
- The brief is initially built from confirmed findings only. Unresolved sections use `To be confirmed`.
- Questions are generated from unsettled findings and sorted by a deterministic score.

### Optional model

- The API accepts a strict `{ text }` request with at most 8,000 characters.
- Provider selection and credentials come from server-side environment variables, never `VITE_` variables.
- The server checks its in-memory rate limit (20 requests per 10-minute window per IP per process), applies a timeout, and validates the candidate response shape.
- With no provider/key/model, the endpoint responds `200` with `{"ok":false,"code":"DISABLED"}`. Expected provider outcomes use HTTP 200; malformed input returns 400 and unsupported methods return 405.
- The browser's AI check control is enabled by default; users can turn it off before reviewing.

### Client trust layer

- Quotes must be locatable in the original request; offsets are calculated against that text, not accepted from the model.
- Unsupported or malformed candidates are rejected. Candidate labels/reasons/questions are sanitised and length-capped.
- Overlapping candidates are deduplicated against existing findings. A model cannot silently promote uncertainty over a confirmed finding; where a status conflict is accepted, the less certain status is kept.
- Questions are rebuilt from the merged findings.
- `mergeModelFindings` reports accepted candidates and blocked ungrounded claims so the UI can make the trust result visible.

## Technical decisions

- **Rules first:** the browser always has a useful baseline review, even when AI is not configured or available.
- **Client-side quote verification:** the model is an optional candidate source; evidence must still be found in the user's own request.
- **Always-200 expected AI outcomes:** disabled, rate-limited, timeout, and provider/output failures are JSON statuses rather than transport errors. The API still uses 400 for malformed requests and 405 for non-POST methods.
- **NodeNext and `.js` imports:** `tsconfig.server.json` type-checks `api/`, `server/`, and shared core files with NodeNext so native ESM imports resolve in the Vercel function.
- **No storage:** request content and edits are held in React state for the page session; there is no accounts system or database.
- **Same-origin endpoint:** browser requests use `/api/analyze`, so the static app does not hard-code a deployment host and can run on a Vercel Preview URL or configured domain.
- **Shared handler:** Vercel, Vite development, and Vite preview all call `server/analyzeHandler.ts`, reducing differences in request handling.
- **Local font and restrictive headers:** Inter assets are bundled locally. Vercel headers restrict scripts, fonts, connections, framing, and other browser capabilities to the configured policy.

## Deployment shape

Vercel builds the static site to `dist` and deploys `api/analyze.ts` as a serverless function with a 30-second maximum duration. `vercel.json` sends non-API paths to `index.html` for the single-page app and applies the response security headers. Vite preview exercises the production assets and shared API handler locally, but does not apply Vercel's headers; those headers are checked separately in a browser smoke using the configured Content Security Policy.

For environment variables and deployment steps, see [DEPLOY.md](./DEPLOY.md).

# BriefReady

**From vague request to clear brief. Ask the client before you guess for them.**

BriefReady helps freelancers and small teams turn one project request from chat or email into an evidence-backed draft. It keeps the original wording visible, separates confirmed facts from unclear and missing decisions, and prepares an editable brief, questions, and a client-ready Alignment Pack.

**Live app:** [https://brief-ready-flax-two.vercel.app/](https://brief-ready-flax-two.vercel.app/)

## Judge's quick path

In about 3 minutes:

1. Click **Try bakery example** and review the generated findings.
2. Open **Why this playbook?** and change the project type if useful.
3. Open **Client reply**, click **Use sample reply**, review proposals and apply accepted changes.
4. Enable **Evidence mode** and open **How accurate is this?**.

## Screenshots

### Landing hero

![BriefReady landing hero](./docs/screenshots/landing-hero.png)

### Sample picker and request input

![Vague, detailed, and tricky sample cards above the request input](./docs/screenshots/sample-picker-and-input.png)

### Request review

![Request review with the original wording and confirmed findings](./docs/screenshots/request-review.png)

### Alignment Pack
![Editable Alignment Pack with project summary and confirmed scope](./docs/screenshots/alignment-pack.png)

### Client reply with source labels

![Before and after brief after applying a source-labelled client reply](./docs/screenshots/client-reply.png)

### Evidence mode

![Evidence mode showing exact quote support in questions](./docs/screenshots/evidence-mode.png)

## What works today

- Paste one request (12–8,000 characters), or load a built-in sample.
- Review the original wording alongside findings labelled **Confirmed**, **Unclear**, or **Missing**. Quoted findings point to exact text in the request.
- Flag seeded vague terms and evaluate common project decisions with deterministic, English-focused rules.
- Optionally request server-side model candidates; the browser checks their quotes and merges only acceptable candidates into the rules review.
- Edit the generated brief, checklist, and questions; add, remove, reorder, or select items; copy or download the output.
- Keep unresolved brief sections marked **To be confirmed** and prepare prioritised questions without automatically contacting the client.
- Prepare an editable Alignment Pack with confirmed scope, open decisions, priority questions, and a checklist. Copy or print it without including the original request.
- Explore curated **Expectation Gap** readings for vague terms. Each interpretation is clearly illustrative and never changes the underlying Confirmed / Unclear / Missing evidence.
- Track high-impact open decisions in a memory-only **Kickoff Readiness** work queue. Statuses do not silently change the review evidence.
- Preview the workflow in an animated bakery example; skip or replay it, respect reduced-motion preferences, and load the sample without automatically starting a review.
- Flag scope and payment phrases as “worth a conversation,” show the exact quote and reason, and feed suggested clarifying questions into the existing question list.
- Compose selected, edited questions in friendly chat, formal email, or short WhatsApp templates; no message is sent automatically.
- Show a plain guesses-avoided count and offer four first-time guide cards for vague, detailed, tricky, and prompt-injection test samples.
- Make AI trust checks visible with the number of accepted grounded findings and ungrounded claims blocked.
- Preview possible Expectation Gap readings directly from an unclear phrase or finding, and show a kickoff verdict with shortcuts to gaps and scope risks.
- Copy the complete Alignment Pack with one **Copy everything** action.
- Use the rules engine without a configured model provider.
- Detect project-type playbooks and let the user override the type with a visible trigger explanation.
- Paste a client reply, review proposed resolutions/conflicts/new details and apply only accepted changes.
- Link an exact unmatched reply sentence to an open question, process up to three replies, and undo the latest accepted reply without discarding earlier accepted replies.
- Preserve edited brief/checklist lines as generated content updates; edited text no longer carries an unsupported source quote.
- Show source evidence chips in Questions and the Alignment Pack; Evidence mode audits the current editable brief and checklist, including user-edited and unresolved items.
- Toggle Evidence mode and open measured, held-out evaluation results in the app.
- Dismiss or edit finding labels/questions, restore dismissed findings and keep exact quotes immutable.
- Use the guided Review → Questions → Client reply → Brief & handoff flow.
- Save or open a complete `.briefready.json` session explicitly: **Save .json** downloads the versioned session file, and **Open .json** imports it through a file picker after Zod validation. These operations are user-owned local files; no server-side session storage is used.

## Run locally

Requires Node.js 20 or newer.

```sh
git clone https://github.com/lakshmiv3322/BriefReady.git
cd BriefReady
npm ci
npm run dev
```

Open the local URL printed by Vite. Run the production checks with:

```sh
npm run check
npm run test:e2e
```

`npm run check` runs lint, type-checking, the unit tests, a production build, and the production-output secret scan. `npm run test:e2e` runs the Playwright Chromium smoke tests and starts Vite dev if needed. To inspect the built site locally, run `npm run build` followed by `npm run preview`.

Deployment instructions are in [docs/DEPLOY.md](./docs/DEPLOY.md). Architecture and test details are in [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) and [docs/TESTING.md](./docs/TESTING.md).

## Configuration

The optional model runs only through the server-side `/api/analyze` endpoint. Do not prefix these names with `VITE_`.

| Variable      | Purpose                                                                  |
| ------------- | ------------------------------------------------------------------------ |
| `AI_PROVIDER` | `none`, `gemini`, `openai`, or `anthropic`                               |
| `AI_API_KEY`  | Server-side secret for the selected provider                             |
| `AI_MODEL`    | Model identifier supported by the selected provider                      |
| `AI_BASE_URL` | Optional OpenAI-compatible API base URL; ignored by Gemini and Anthropic |

With `AI_PROVIDER=none`, or without the required provider configuration, the server returns a disabled response and the app retains the rules-only review. A provider and internet connection are required for an AI check to succeed. Configure secrets separately for Vercel Preview and Production; see [docs/DEPLOY.md](./docs/DEPLOY.md).

## How the three layers work

```mermaid
flowchart LR
  U[User pastes request] --> R[Rules engine in browser]
  R --> A[Optional same-origin API]
  A --> M[Configured language model]
  M --> T[Client trust checks]
  R --> T
  T --> O[Editable review brief questions]
  O --> U
```

1. **Rules layer:** deterministic TypeScript analyses the request in the browser and provides the baseline review.
2. **Model layer:** when enabled and configured, the serverless endpoint sends the request to the selected model and validates the response shape. A missing provider or upstream failure does not replace the baseline with an error page.
3. **Trust layer:** the browser verifies model quotes against the submitted text, rejects unsupported candidates, deduplicates overlap, and rebuilds questions from the merged findings.

For details, see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Technology

| Area              | Technology                                                          |
| ----------------- | ------------------------------------------------------------------- |
| App               | React 18, TypeScript (strict), Vite                                 |
| Styling and icons | Tailwind CSS 3, PostCSS, Autoprefixer, Lucide                       |
| Core logic        | Pure TypeScript rules and text/quote validation                     |
| API               | Vercel Node function with a shared handler for Vite dev and preview |
| Validation        | Zod                                                                 |
| Tests             | Vitest, jsdom, Testing Library, Playwright                          |
| Quality           | ESLint, TypeScript, Prettier                                        |
| Font              | Inter Variable and Source Serif 4 served from local font packages   |
| State and routing | React `useState` / `useReducer`, `AppStateContext`, and `react-router-dom` v7 routes: `/` landing, `/app` workspace, `/accuracy`, `/privacy`, and `*` |

## AI and tool disclosure

- **Development:** GitHub Copilot was used as an AI coding assistant.
- **Organisers' optional credits:** the optional AI-tool credits were not used.
- **Accounts:** no login or demo account is required.
- **Runtime AI:** the app can call a user-configured Gemini, OpenAI-compatible, or Anthropic model through the server-side API. No model is bundled with the app; the operator supplies provider, model, and credentials. The model provider may process the request text when AI mode is configured and enabled.
- **Runtime and build dependencies:** the direct dependencies and their declared package licences are listed below. Development tools are included because they are declared direct dependencies in `package.json`. SPDX identifiers are taken from the installed package metadata; consult each package for full terms. This list covers direct dependencies, not every transitive package.

| Package                       | Licence    |
| ----------------------------- | ---------- |
| `@fontsource-variable/inter`  | OFL-1.1    |
| `@fontsource-variable/source-serif-4` | OFL-1.1 |
| `clsx`                        | MIT        |
| `lucide-react`                | ISC        |
| `react`                       | MIT        |
| `react-dom`                   | MIT        |
| `react-router-dom`            | MIT        |
| `zod`                         | MIT        |
| `@eslint/js`                  | MIT        |
| `@playwright/test`            | Apache-2.0 |
| `@testing-library/jest-dom`   | MIT        |
| `@testing-library/react`      | MIT        |
| `@testing-library/user-event` | MIT        |
| `@types/node`                 | MIT        |
| `@types/react`                | MIT        |
| `@types/react-dom`            | MIT        |
| `@vercel/node`                | Apache-2.0 |
| `@vitejs/plugin-react`        | MIT        |
| `autoprefixer`                | MIT        |
| `eslint`                      | MIT        |
| `eslint-plugin-jsx-a11y`      | MIT        |
| `eslint-plugin-react-hooks`   | MIT        |
| `eslint-plugin-react-refresh` | MIT        |
| `jsdom`                       | MIT        |
| `postcss`                     | MIT        |
| `prettier`                    | MIT        |
| `tailwindcss`                 | MIT        |
| `typescript`                  | Apache-2.0 |
| `typescript-eslint`           | MIT        |
| `vite`                        | MIT        |
| `vitest`                      | MIT        |

## Privacy approach

- Request text is analysed in the browser by the rules engine and is not written by the app to local storage, session storage, cookies, or a database.
- The **Use AI check** control is enabled by default. If enabled, the browser sends the request to the same-origin API. With no provider configured, the API returns `DISABLED`; if a provider is configured, the server sends the text to that external model provider. Turn the control off to avoid the model/API request and use the browser rules review only.
- API responses are marked `Cache-Control: no-store`; this does not make claims about retention by the hosting platform or a configured model provider. Review the provider's terms and privacy settings before enabling AI for sensitive client text.
- The interface warns users not to paste private client details. Model responses are treated as candidates, not authoritative facts.

## Verification snapshot

Latest verification:

- `npm run verify:docs`: passed; documentation link check scanned 7 required documents.
- `npm run check`: passed; 36 unit-test files and 243 tests passed, TypeScript and ESLint passed, production build completed, and 17 output files passed the secret scan.
- `npm run test:e2e`: passed; 12 Chromium tests.
- Bundle: 149.48 kB gzip for the JavaScript bundle (under 165 kB); Vite also reports a 520.30 kB uncompressed chunk warning.
- Evaluation summary: 50 development and 24 held-out synthetic request cases, plus 16 paired reply cases. Held-out false-confirm rate 0.0%; confirmed recall 55.6%; unclear F1 66.7%; missing F1 3.8%; reply precision 67.9%; reply recall 46.3%. These are synthetic-team measurements, not real-world accuracy guarantees.
- `npm audit --omit=dev`: passed; 0 vulnerabilities.
- Production preview API: returned HTTP 200 with `{"ok":false,"code":"DISABLED"}` when AI was unconfigured.
- Browser smoke under the configured Content Security Policy: app and local fonts loaded, review completed, with no browser console or page errors.

The ErrorBoundary unit test intentionally triggers and captures a simulated React render failure. These are test diagnostics, not an ordinary-use application error. More coverage detail and manual checks are in [docs/TESTING.md](./docs/TESTING.md).

## Known limitations

- Rule patterns and question phrasing are English-focused. Unicode input can be handled, but other languages are not comprehensively analysed.
- The rules are heuristic; unusual wording, implicit requirements, and nuanced context can be missed or classified incorrectly. Confirm the result with the client.
- Optional AI needs an internet connection and valid server-side provider configuration. Providers can fail, change, or apply their own processing and retention terms.
- The rate limiter is best-effort, in-memory, and per server instance; it is not a distributed quota.
- Edits and pasted requests are in memory for the current page session only. There are no accounts, database, integrations, or automatic client messages.
- This is a draft brief, not a contract, estimate, or substitute for client approval.

## Licence

The BriefReady project is released under the [MIT License](./LICENSE). Third-party dependencies retain their respective licences listed above.

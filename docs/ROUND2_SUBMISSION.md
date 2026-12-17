# Round 2 submission answers

The responses below describe the current repository. Round 3 ideas at the end are proposals, not shipped features.

## Features completed

```text
Paste one project request and view its original wording beside the review.
Label extracted information Confirmed, Unclear, or Missing; quote the exact request wording for quoted findings.
Detect a seeded set of vague terms and raise questions for unresolved project decisions.
Generate an editable draft brief and deliverables/client/confirmation checklist from confirmed details, leaving unresolved sections To be confirmed.
Generate prioritised client questions with evidence links; edit, select, reorder, expand, and copy questions.
Edit brief and checklist items, add or remove items, reset generated content, copy in multiple formats, and download the brief as Markdown.
Optionally request server-side model findings and verify candidate evidence in the browser before merging.
Continue with the rules-based review when AI is disabled or unavailable.
Prepare an editable, print-ready Alignment Pack that excludes the pasted request by default and supports copy/print output.
Explore curated Expectation Gap readings for ambiguous wording and open a compact preview directly from a highlighted review phrase.
Track high-impact open decisions with an in-memory Kickoff Readiness work queue.
Add a scope/payment risk scanner that labels hits as worth a conversation and suggests exact questions.
Compose selected edited questions in friendly chat, formal email, or short WhatsApp templates.
Show a plain guesses-avoided count, four first-time sample cards, a kickoff verdict, and shortcuts to the highest-value review tools.
Expose visible AI trust counts for accepted verified candidates and blocked ungrounded claims.
```

## Technology and implementation details

BriefReady is a single-page React 18, TypeScript, Vite, and Tailwind CSS 3 app with one Vercel serverless endpoint. The browser runs a deterministic TypeScript rules engine to extract supported details, identify vague language, mark missing decisions, and rank questions. When the AI check is enabled, the browser can send the request to `/api/analyze`; the server validates it and calls the configured Gemini, OpenAI-compatible, or Anthropic provider. The model returns candidates only. The browser verifies that quotes exist in the original text, rejects unsupported candidates, handles overlap conservatively, and rebuilds the questions.

The current verified build includes 140 unit tests across 26 files and six passing Playwright Chromium smoke tests. The production build and 11-file secret scan pass; the current production JavaScript bundle is approximately 316 kB (approximately 91 kB gzip), with 18.76 kB of CSS.

The hardest engineering work was preserving exact quote offsets while normalising punctuation and whitespace, preventing vague language from becoming falsely Confirmed, constraining model output to evidence from the user's text, and keeping a complete baseline review when the optional provider cannot run.

## What changed from the Round 1 proposal, and why

- **Rules + optional model:** The planned rules-then-model flow is implemented as rules first with an optional model check. This makes the product usable when no API key or provider is configured.
- **Quote check:** The proposal's quote check is now enforced in the browser for model candidates, with offsets derived from the submitted text rather than supplied by the model.
- **Server API:** The server-side key and input length limit remain as proposed. The Vercel function, Vite development middleware, and Vite preview use the same request handler so local and deployed request behavior share the same implementation.
- **AI control:** Added the **Use AI check** switch, skip action, and status notice so users can choose rules-only analysis or stop waiting for the optional model call.
- **Review and editing:** The implemented interface includes filters, highlighted original quotes, an editable brief/checklist, and prioritised questions. The original plan mentioned editing findings themselves; the current app edits the generated brief, checklist, and questions, but not the underlying finding cards.
- **Discovery and trust polish:** The review now starts with a kickoff verdict and shortcut badges for Expectation Gap and Scope Risks. Highlighted unclear phrases can open a compact interpretation preview. The input also includes an explicit prompt-injection quick test, and successful AI reviews show accepted candidate and blocked ungrounded-claim counts.
- **Freelancer handoff tools:** Alignment Pack, Scope Risks, and tone-based message composition are shipped as in-memory, editable tools. They do not contact clients or create saved records.
- **Privacy and data:** No accounts or database were added. Request content remains in page state and is not saved by the app. When the AI check is enabled and a provider is configured, request text is sent to that provider; this external processing is a necessary disclosure beyond a purely local workflow.
- **Visual identity and stack:** No changes to the proposed React/Vite/Tailwind stack or the navy/indigo and status-colour visual direction.
- **Not implemented from the proposal:** Automated external integrations and automatic client messaging remain out of scope. The app generates content for the user to review and send themselves.

## Limitations and intentional boundaries

- Rules and question templates are English-focused. Unicode text is supported by input and quote-offset handling, but non-English analysis is not comprehensive.
- Rule-based extraction is heuristic, so unusual phrasing can still be missed or misinterpreted; users should review findings and generated questions. Regression tests now prevent the identified portfolio case from confirming a website or gallery unless the request explicitly names the website or gallery, and keep acceptance criteria together with their evidence.
- The AI check requires internet access and valid server-side provider configuration. A live synthetic API check on 17 December 2026 returned `UPSTREAM`, so AI was not working in that deployment at that time. The latest local code classifies common provider failures without exposing provider response bodies; that change must be deployed and retested before claiming the production AI check works. When configured, the provider receives request text; provider availability, output quality, and retention are outside the app's control.
- The rate limiter is in-memory and per server instance, so it is best-effort rather than a global production quota.
- Requests and user edits are intentionally not saved across page reloads. There are no accounts, database, reply import, or client integrations.
- The app does not produce a legal contract or guarantee that a brief is complete; the client and freelancer still need to agree on it.
- The Vercel production deployment is available, but its AI endpoint must be retested after deploying the provider-error diagnostics. Private-window behavior, production headers, and any apex/custom domain still require owner-side verification.

## Updated project PDF outline

### Slide 1 — BriefReady: From vague request to clear brief

- Product purpose and tagline.
- The user problem: project requests leave scope and acceptance details unstated.
- Screenshot: input screen, with a sample request and privacy note.

### Slide 2 — The workflow we shipped

- Paste → extract → label → flag → build → copy.
- Show Confirmed, Unclear, Missing and exact evidence quotes.
- Screenshot: bakery sample review with original wording and highlighted evidence.

### Slide 3 — Turning review into usable work

- Confirmed-only initial brief; unresolved sections remain To be confirmed.
- Editable checklist and short, prioritised questions.
- Screenshot: brief/checklist and questions tabs with copy controls.

### Slide 4 — Architecture and trust

- Diagram: browser rules engine → optional server function/model → browser quote validation → editable outputs.
- Explain the rules-only fallback, server-held credentials, and client-side evidence checks.
- State that the model is optional and its provider may process request text when enabled.

### Slide 5 — Engineering and test evidence

- React, Vite, TypeScript, Tailwind CSS, Vercel function.
- 140 unit tests across 26 files; 6 passing Chromium smoke tests.
- Production build and secret scan passed; the production JavaScript bundle is approximately 316 kB (91 kB gzip) and CSS is approximately 18.76 kB.
- Screenshot: test output or production deployment with sensitive information removed.

### Slide 6 — What changed and what remains

- Explain the optional AI switch, rules-only fallback, shared handler, and browser-side quote verification.
- Limitations: English-focused heuristics, in-memory rate limit, no persistence, optional provider data processing.
- Screenshot: mobile-sized screen or disabled-AI rules-only result after manual QA.

### Slide 7 — Next improvements and contribution

- Present the three proposed Round 3 improvements as future proposals only.
- Add the actual member contribution statement after the team reviews and approves it.
- Include the final deployed link and any requested credits.

## Member contribution statement template

> **[Member name] — [role/team]:** I contributed to BriefReady by [specific work personally completed]. I worked on [features/files or responsibilities] and helped verify [tests, deployment, or user checks]. GitHub Copilot was used as a development assistant. This statement reflects my contribution and has been reviewed by the team.

For a solo submission, replace the bracketed fields with the member's accurate role and contribution; do not claim work that was not personally completed.

## Three proposed Round 3 improvements

These are refinements of the Round 1 Appendix F proposals. They are not implemented or promised as shipped functionality.

### 1. Client-reply loop

**What it is:** Let the user paste a client's reply alongside the current request and analysis. Re-analyse the reply as a second evidence source, show which open decisions it addresses, and compare the previous and updated brief while retaining unanswered questions.

**What it changes for the user:** The user could move an agreed brief toward readiness without losing the source of each detail. The original request and reply would remain distinct evidence sources; the app would not send messages or contact the client.

### 2. Project-type playbooks

**What it is:** Add tested decision catalogs and question sets for project types already represented by the app, such as websites, ecommerce, mobile apps, branding, video, writing, and dashboards. Include a user-controlled project-type override rather than relying only on automatic detection.

**What it changes for the user:** The gap review and questions could better match the chosen project domain. The playbooks would still be prompts for human confirmation, not claims that a decision has been settled.

### 3. Measured accuracy and evidence mode

**What it is:** Build an in-repository evaluation set using appropriately anonymised and permissioned requests, report quote validity and status precision/recall, and add an evidence view that shows the exact supporting quote—or explicitly indicates that a line has no source evidence.

**What it changes for the user:** Users and reviewers could inspect the evidence behind each brief line and see measured strengths and failure cases. Evaluation data would need careful privacy review and would not include client text without permission.

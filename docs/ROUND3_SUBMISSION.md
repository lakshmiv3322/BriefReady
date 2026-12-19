# BriefReady Round 3 submission facts

## Final working project link

`LIVE_URL_HERE`

## Final source-code repository

`lakshmiv3322/BriefReady`

## Complete feature list

### Round 1 core

- Paste and sanitize a project request.
- Compare original wording with Confirmed, Unclear and Missing findings.
- Quote exact confirmed/unclear source text.
- Generate a confirmed-only draft brief and checklist.
- Generate, edit, reorder, select and copy priority questions.

### Round 2 additions

- Editable Alignment Pack and print/copy output.
- Curated Expectation Gap readings.
- Kickoff Readiness tracking.
- Scope-risk detection and tone-based question composer.
- Landing hero, sample cards and prompt-injection quick test.
- Visible model candidate trust counts.
- Optional server-side AI with rules-only fallback.

### Round 3 improvements

- Project-type playbooks with triggers, confidence, manual override and playbook-specific missing decisions.
- Client reply analysis with proposed resolutions, still-vague, conflict, new and related findings.
- Evidence mode, source-aware brief/checklist items and measured held-out accuracy.
- Finding dismiss/edit/restore controls.
- Guided Review, Questions, Client reply and Brief & handoff flow.
- Hostile-input, stale-AI, responsive and AI-fallback reliability coverage.

## Technical architecture and implementation

BriefReady is a React, Vite and strict TypeScript app with Tailwind and one Vercel serverless `/api/analyze` function. Pure browser rules generate the baseline. Optional model candidates are quote-checked before merge. Source documents and finding lifecycle states support replies and evidence. Playbooks add missing decisions only and never manufacture confirmed facts.

## Improvements completed after Round 2

- Accuracy fixes: portfolio-only requests no longer confirm a website or gallery; project quotes include the deliverable noun; acceptance evidence is contiguous; responsibility owners remain separate; labels are quote-derived.
- Project-type playbooks: seven domain catalogs plus general fallback and manual override.
- Client reply loop: rules propose changes from a second source document; only accepted proposals change active findings.
- Evidence mode: every brief/checklist line can show exact source evidence or no evidence.
- Accuracy measurement: 30 development and 12 held-out synthetic cases, held-out metrics and failure examples.
- Interface: one status strip, four-step guided flow, grouped/collapsible confirmed findings and contextual side tools.
- Review controls: dismiss/edit/restore and immutable quote offsets.
- Reliability: stale AI protection, double-submit guard, AI-fallback journey and hostile text coverage.

## Testing details

- Full unit/component suite: 179 tests across 32 files.
- Playwright Chromium: 7 smoke journeys.
- Evaluation: 30 development and 12 held-out synthetic requests.
- Held-out: quote validity 100%; false-confirm rate 23.1%; unsupported brief lines 0; not-a-request accuracy 100%.
- The held-out missing precision is 0.0% and must not be presented as perfect accuracy.
- Browser viewports: 320, 360, 768, 1024, 1280 and 1920 px.

## Roadmap

See docs/ROADMAP.md.

## What does not work yet

- Reply sentence manual linking is not shipped.
- Brief-editor edits are not yet re-applied automatically after every reply/playbook change.
- Manual text-selection/add-finding is not shipped.
- AI provider availability depends on deployment credentials and provider configuration.
- The no-storage and English-focused heuristics remain documented limitations.
- Zod 3.25.76 has a documented high advisory; it was left unchanged until a controlled Zod 4 migration can be verified.

## Final product PDF outline

1. Problem and users.
2. One-minute product tour.
3. Evidence-backed review.
4. Project playbooks.
5. Client reply loop.
6. Evidence and measured accuracy.
7. Architecture and privacy.
8. Testing evidence.
9. Limitations and roadmap.

## Member contribution template

> I contributed to BriefReady by implementing and testing the agreed feature areas. GitHub Copilot was used as a development assistant. No contribution or result outside my actual work is claimed.

# BriefReady Round 3 submission facts

## Final working project link

[https://brief-ready-flax-two.vercel.app/](https://brief-ready-flax-two.vercel.app/)

The site URL returned its app shell. A synthetic POST to `/api/analyze` returned HTTP 200 with provider `gemini` during verification. This checks the currently hosted endpoint only; redeploy the latest workspace changes and repeat the check before claiming the latest code is live.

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
- Manual linking of one exact unmatched reply sentence to an open question, plus a three-reply limit and stacked in-memory undo.
- Evidence mode with source chips in the brief, questions and Alignment Pack; the audit includes edited lines and checklist rows.
- Brief/checklist edits preserved when generated content changes; edited text no longer retains unsupported quote evidence.
- Paired synthetic reply evaluation with explicit precision, recall and wrong-resolution rate.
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
- Accuracy measurement: 50 development and 24 held-out synthetic cases, plus 16 paired synthetic reply cases and held-out failure metrics.
- Interface: one status strip, four-step guided flow, grouped/collapsible confirmed findings and contextual side tools.
- Review controls: dismiss/edit/restore and immutable quote offsets.
- Reliability: stale AI protection, double-submit guard, AI-fallback journey and hostile text coverage.

## Testing details

- Full unit/component suite: 241 tests across 36 files.
- Playwright Chromium: 12 smoke and axe journeys, including dirty-state browser Back and Forward behavior.
- Evaluation: 50 development and 24 held-out synthetic requests, plus 16 paired synthetic replies.
- Held-out: quote validity 100.0%; false-confirm rate 0.0%; confirmed recall 55.6%; unclear F1 66.7%; missing F1 3.8%; unsupported brief lines 0; not-a-request accuracy 100%.
- Reply evaluation: precision 67.9%; recall 46.3%; wrong-resolution rate 32.1%.
- These synthetic-team metrics are distinct from real-world accuracy and must not be presented as a 100% guarantee.
- Maximum-length request and reply (8,000 characters each): 7.4 ms in the latest local benchmark, below the 500 ms target; timing varies by environment.
- The held-out missing precision is 0.0% and must not be presented as perfect accuracy.
- Browser viewports: 320, 360, 768, 1024, 1280 and 1920 px.

## Roadmap

See docs/ROADMAP.md.

## What does not work yet

- Manual reply linking is sentence-level; selecting an arbitrary substring is not supported.
- A refresh clears in-memory request, reply, and editor state; the page warns before navigation when edits are present.
- User-added findings use an exact-sentence picker, not arbitrary text selection.
- The hosted endpoint currently responds, but the latest workspace changes still need to be deployed and verified against the live UI.
- AI provider availability depends on deployment credentials and provider configuration.
- The no-storage and English-focused heuristics remain documented limitations.
- Zod 3.25.76 has a documented high advisory; it was left unchanged until a controlled Zod 4 migration can be verified.

## Product PDF outline

Not exported in this repository. The deck/video submission package can use the following outline once an export is produced:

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

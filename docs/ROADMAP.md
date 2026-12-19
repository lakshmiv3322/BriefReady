# BriefReady product roadmap

## v1.0: shipped

Evidence-backed request review, the Alignment Pack, questions/composer, project playbooks, client replies, Evidence mode, finding controls, local `.briefready.json` save/open, and the redesigned public and app shells are shipped.

**Exit criteria:** `npm run verify:docs`, `npm run check`, and `npm run test:e2e` pass; all shipped screenshots are refreshed; privacy and CSP behavior are documented; no account or server-side request storage is required.

## v1.1: next

- Partial-sentence linking for unmatched reply text, preserving exact quote offsets.
- Broader consented evaluation coverage for playbooks and paired replies.
- Hinglish handling without weakening English quote grounding.
- Keyboard shortcuts for review and reply actions.
- Independent assistive-technology and screen-reader smoke audit.

**Exit criteria:** sentence-linking is covered by unit and Playwright tests; synthetic reply precision and recall stay at or above the latest measured values; a consented Hinglish set reaches F1 >= 0.75 for confirmed findings and >= 0.60 for unclear findings; a documented independent screen-reader audit has no unresolved critical or serious findings.

**Dependencies:** source-aware evidence remains intact, privacy review for all real examples, independent consent and anonymisation procedures, and enough diverse test material to avoid overfitting.

## v2.0: later

- Optional repeatable project-type templates.
- Team sharing through explicit export/import only, with no server-side data storage.
- Chat/email integrations that start from existing workflows and never send automatically.
- Larger real-world evaluation sets across languages and industries.

**Exit criteria:** at least 200 individually consented real requests with source attribution and recorded uncertainty, measured false-confirm rate <= 0.10, confirmed recall >= 0.75, and a re-run independent screen-reader audit with no critical or serious findings.

**Dependencies:** stronger evaluation governance, participant consent and redaction, privacy review, and infrastructure only if it remains compatible with the no-storage promise.

## Not planned

- Accounts or server-side storage for the core review flow.
- Automatic client contact or automatic reply submission.
- AI output presented as a guaranteed fact or substitute for client approval.
- Silent settling of unclear requirements.
- Real-world accuracy claims derived only from synthetic data.

BriefReady will not silently settle a reply, contact clients, store request text, add accounts for this core flow, or present heuristic output as guaranteed fact. Any future account or storage feature must be optional and clearly disclosed.

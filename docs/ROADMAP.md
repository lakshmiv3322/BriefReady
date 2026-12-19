# BriefReady product roadmap

## Now: shipped

BriefReady currently provides evidence-backed request review, optional AI candidate checking, the Alignment Pack, questions/composer, project playbooks, the client-reply loop, evidence mode, finding controls, and measured synthetic accuracy results.

## Next

- Add partial-sentence selection for manual reply linking; the current control links a complete unmatched sentence to an open question.
- Expand paired reply and playbook evaluation with broader synthetic cases and only appropriately consented real examples.
- Add more languages and mixed-language handling, starting with Hinglish and then other supported languages.
- Add keyboard shortcuts for review and reply actions.

Dependencies: source-aware evidence remains intact, privacy review for real examples, and community/user testing.

## Later

- Exportable saved briefs as user-owned files.
- Optional client templates for repeat project types.
- Team sharing with explicit export/import and no server-side data storage.
- Email/chat integrations that start from the user's existing workflow, never send automatically.
- Larger consented evaluation sets and independent assistive-technology audits.

Dependencies: privacy review, stronger evaluation governance, infrastructure only if it remains compatible with the no-storage promise.

## Not planned inside the current product principle

BriefReady will not silently settle a reply, contact clients, store request text, add accounts for this core flow, or present heuristic output as guaranteed fact. Any future account or storage feature must be optional and clearly disclosed.

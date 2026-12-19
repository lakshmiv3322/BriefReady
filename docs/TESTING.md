# Testing BriefReady

## Commands

```sh
npm run lint
npm run typecheck
npm run test:run
npm run build
npm run verify:build
npm run test:e2e
```

`npm run check` combines lint, type-checking, unit tests, production build, and build-output scanning. `npm run test:e2e` runs Playwright in Chromium and starts the Vite dev server if one is not already available.

## Latest verified results

Latest verification:

| Check                                        | Result                                                             |
| -------------------------------------------- | ------------------------------------------------------------------ |
| ESLint                                       | Pass                                                               |
| TypeScript app and NodeNext server checks    | Pass                                                               |
| Vitest                                       | 36 files, 243 tests passed                                         |
| Production build                             | Pass                                                               |
| Production output secret scan                | Pass; 17 files scanned                                             |
| Playwright Chromium                          | 12 smoke/axe tests passed                                         |
| JavaScript bundle                            | 149.48 kB gzip; 520.30 kB uncompressed                             |
| Built app under the configured CSP           | Pass; review flow, local font loading, and browser console checked |
| Vite preview `/api/analyze` with AI disabled | HTTP 200, `DISABLED` JSON response                                 |
| Current public `/api/analyze`                | Synthetic POST returned HTTP 200 with provider `gemini`; this does not prove the latest workspace changes are deployed |
| Maximum-length request + reply               | 8,000 characters each analyzed in 11.7 ms in the latest local run; under the 500 ms target |

The ErrorBoundary test intentionally renders a throwing component and suppresses the expected React error log in its own test. React/jsdom may still print diagnostic output for that simulated failure during the overall test run; it is not a failed assertion or ordinary application console output.

## Edge-case matrix

| Area                     | Covered cases                                                                                                                                     | Evidence                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Input validation         | Empty, too short, valid, over 8,000 characters; CRLF, control/zero-width characters, NBSP, blank lines                                            | `tests/core/text.test.ts`, `tests/components/InputScreen.test.tsx` |
| Quote grounding          | Missing/empty/ellipsis quotes, first occurrence, beginning/end, curly quotes, whitespace variation, emoji and non-Latin text, 200 generated cases | `tests/core/quotes.test.ts`                                        |
| Sentence splitting       | Decimal values, currency (`Rs. 5,000`), abbreviations, line breaks, offsets                                                                       | `tests/core/text.test.ts`                                          |
| Rule findings            | Bakery outcomes, detailed request negative case, case variants including `A.S.A.P.`, word boundaries, repeated terms, merged style phrases        | `tests/core/vague.test.ts`, `tests/core/analyze.test.ts`           |
| Extraction and decisions | Negation/questions, explicit quantities and responsibility, signature lines, vague quote exclusion, ranked deadline/pages/budget questions        | `tests/core/extract.test.ts`, `tests/core/analyze.test.ts`         |
| Brief and checklist      | Confirmed-only content, `To be confirmed`, injection-like text, client/deliverable/confirm items                                                  | `tests/core/brief.test.ts`, `tests/hooks/briefReducer.test.ts`     |
| Model trust              | Fabricated quotes and visible blocked-claim count, grounded candidates and visible accepted count, status/overlap merging, cap on missing candidates, hostile markup | `tests/core/merge.test.ts`, `tests/components/ResultsScreen.test.tsx` |
| Output                   | Stable Markdown, clean plain text, no `undefined`/`null`, clipboard fallback and download naming                                                  | `tests/core/serialize.test.ts`, `tests/lib/export.test.ts`         |
| Security invariants      | No storage APIs or unsafe HTML APIs in app source; no `console.log`/`console.debug`, TODO/FIXME, or unsafe `any` markers                          | `tests/security.test.ts`                                           |
| Accessibility            | Colour contrast thresholds                                                                                                                        | `tests/accessibility.test.ts`                                      |
| UI flows                 | Review filters and original quote rendering; brief/question editing and copying; friendly invalid-request and error-boundary states               | `tests/components/`, `tests/hooks/`                                |
| Product polish           | Editable Alignment Pack; original-request exclusion; print-only packing; curated Expectation Gap readings with Review preview; kickoff verdict shortcuts; in-memory kickoff tracker; skippable/replayable landing demo; scope-risk hits; tone-based message composition; four sample cards including prompt injection | `tests/components/AlignmentPack.test.tsx`, `tests/components/ResultsScreen.test.tsx`, `tests/components/InputScreen.test.tsx`, `tests/components/QuestionsPanel.test.tsx`, `tests/e2e/smoke.spec.ts` |
| Browser smoke            | Landing example and prompt-injection sample; kickoff shortcuts; scope-risk and guesses counter behavior; reduced-motion behavior; multi-reply apply/undo, manual sentence linking, playbook-change preservation, brief edit/copy, question copy, browser Back warning and Forward recovery, no console error/warning, 320 px width, keyboard tab movement | `tests/e2e/smoke.spec.ts`                                          |

## Manual QA checklist

- [ ] Deploy the latest workspace changes to a Vercel Preview URL; verify `/` and `/api/analyze` again.
- [ ] Open the deployment in a private/incognito window and confirm it loads without credentials or stored browser state.
- [ ] Run every built-in sample and compare the review, brief, checklist, and questions with the request text.
- [ ] Turn **Use AI check** off; confirm the rules-only review completes. With provider configuration absent, verify the disabled notice and unchanged rules result.
- [ ] If AI is enabled, verify secrets exist only in the server environment and confirm the provider's processing policy is acceptable for the text used.
- [ ] Edit brief, checklist, and question text; copy each output and verify the clipboard content. Check the manual-copy fallback if clipboard permission is unavailable.
- [ ] Edit the Alignment Pack title and content; copy it and confirm the original request is excluded. Open print preview and confirm only the pack prints.
- [ ] Confirm unresolved brief sections say **To be confirmed** until edited.
- [ ] Traverse the full interface with keyboard only; confirm visible focus and that tabs and dialogs are operable.
- [ ] Test at 200% and 400% browser zoom and on a phone-sized viewport; verify no content or controls become unreachable and no horizontal scrolling occurs.
- [ ] Check the browser console during normal use and verify no errors or warnings.
- [ ] Open print preview and review page breaks and legibility.
- [ ] On the landing screen, skip and replay the bakery animation, then use **Try bakery example** and confirm it only fills the input; test again with reduced motion enabled.
- [ ] Confirm Vercel response headers, environment variables, and custom/apex domain after deployment.

The latest browser test covers 320 px and keyboard movement between tabs. The remaining checklist items require manual deployment/browser QA; they are not represented as automated passes.

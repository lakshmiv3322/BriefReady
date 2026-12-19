# BriefReady Evaluation

## Method

The request development and held-out sets contain 30 and 12 synthetic-team examples. The reply set contains 10 examples. Gold labels were authored separately from engine output.
A predicted quoted finding matches a gold finding when status is equal and spans overlap at least 50% of the shorter span. Missing findings match equal decisions.
Reply predictions are run against their paired request with the same automatically selected playbook used by the results screen. Reply matches require the expected proposal kind, decision and exact quoted text.

## Held-out request result

- Quote validity: 100.0%
- False-confirm rate: 23.1%
- Unsupported brief lines: 0
- Not-a-request accuracy: 100.0%
- False-confirm threshold: 24.0%

Confirmed, unclear and missing metrics:

| Status | Precision | Recall | F1 | Predicted | Gold | Matched |
|---|---:|---:|---:|---:|---:|---:|
| confirmed | 76.9% | 41.7% | 54.1% | 13 | 24 | 10 |
| unclear | 60.0% | 60.0% | 60.0% | 5 | 5 | 3 |
| missing | 0.0% | 100.0% | 0.0% | 96 | 0 | 0 |

## Held-out request examples

- `heldout-001`: missed confirmed: About, Work and Contact; false confirms: none.
- `heldout-002`: missed confirmed: company site; false confirms: none.
- `heldout-003`: missed confirmed: 250 handmade items, Shipping within Delhi only; false confirms: none.

## Client reply evaluation

- Cases: 10; expected proposals: 18; predicted proposals: 19; matched: 18.
- Precision: 94.7%; recall: 100.0%; wrong-resolution rate: 5.3%.
- `reply-005`: unmatched proposals: still-vague: everything; missed gold: none.

## Limitations

The corpus is small and synthetic. It does not establish accuracy across all real-world industries, languages or writing styles.
English is the primary supported language. Hinglish and mixed-language cases are intentionally included and may perform poorly.

## Privacy

No real client text or personal data is included in the evaluation corpus.

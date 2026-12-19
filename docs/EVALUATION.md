# BriefReady Evaluation

## Method

The development and held-out sets contain synthetic-team text only. Gold labels were authored separately from engine output.
A predicted quoted finding matches a gold finding when status is equal and spans overlap at least 50% of the shorter span. Missing findings match equal decisions.

## First-run held-out result

- Quote validity: 100.0%
- False-confirm rate: 23.1%
- Unsupported brief lines: 0
- Not-a-request accuracy: 100.0%
- False-confirm threshold: 24.0% (measured 23.1%, rounded up)

Confirmed, unclear and missing metrics:

| Status | Precision | Recall | F1 | Predicted | Gold | Matched |
|---|---:|---:|---:|---:|---:|---:|
| confirmed | 76.9% | 41.7% | 54.1% | 13 | 24 | 10 |
| unclear | 60.0% | 60.0% | 60.0% | 5 | 5 | 3 |
| missing | 0.0% | 100.0% | 0.0% | 96 | 0 | 0 |

## Three held-out misses

- `heldout-001`: missed the named pages `About, Work and Contact`.
- `heldout-002`: missed the explicit `company site` project phrase.
- `heldout-003`: missed `250 handmade items` and `Shipping within Delhi only`.

## Limitations

The corpus is small and synthetic. It does not establish accuracy across all real-world industries, languages or writing styles.
English is the primary supported language. Hinglish and mixed-language cases are intentionally included and may perform poorly.

## Privacy

No real client text or personal data is included in the evaluation corpus.

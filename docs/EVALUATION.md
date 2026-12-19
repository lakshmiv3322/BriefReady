# BriefReady Evaluation

## Method

The request development and held-out sets contain 50 and 24 synthetic-team examples. The headline reply set contains 16 paired cases.
A predicted quoted finding matches a gold finding when status is equal and spans overlap at least 50% of the shorter span. Missing findings match equal decisions.

## Held-out request result

- Quote validity: 100.0%
- False-confirm rate (base rules): 0.0%
- False-confirm rate (with playbooks): 0.0%
- Unsupported brief lines: 0
- Not-a-request accuracy: 100.0%

| Status | Precision | Recall | F1 | Predicted | Gold | Matched |
|---|---:|---:|---:|---:|---:|---:|
| confirmed | 96.8% | 55.6% | 70.6% | 31 | 54 | 30 |
| unclear | 62.5% | 71.4% | 66.7% | 8 | 7 | 5 |
| missing | 2.0% | 36.4% | 3.8% | 199 | 11 | 4 |

## Client reply evaluation

- Cases: 16; expected proposals: 41; predicted proposals: 28; matched: 19.
- Precision: 67.9%; recall: 46.3%; wrong-resolution rate: 32.1%.

## Limitations

The corpus is synthetic-team data, not real client text or a guarantee of real-world accuracy. The published percentages describe this corpus only. No real-world, Hinglish, industry-wide, or client-specific accuracy claim is implied.

## Privacy

No real client text or personal data is included in the evaluation corpus.

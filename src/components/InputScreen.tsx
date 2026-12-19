import { useRef, type RefObject } from 'react';
import { MAX_INPUT_CHARS } from '../core/constants.js';
import { analyzeRules, InputError } from '../core/analyze.js';
import { sanitizeInput, validateInput } from '../core/text.js';
import type { Analysis } from '../core/types.js';
import { REQUEST_SAMPLES } from '../core/samples.js';
import { copy } from '../core/copy.js';
import { Button, Callout, Card, Field, Switch, Textarea } from './ui/index.js';

interface Props {
  text: string;
  onTextChange: (text: string) => void;
  onClear: () => void;
  onReview: (analysis: Analysis) => void;
  onError: (message: string) => void;
  useAi?: boolean;
  onUseAiChange?: (value: boolean) => void;
  onSaveSession?: () => void;
  onOpenSession?: (file: File) => void;
  mainContentId?: string;
  samplePickerRef?: RefObject<HTMLDivElement>;
  error?: string | null;
}

const featuredSamples = [
  { sample: REQUEST_SAMPLES[0], name: 'Vague', hint: 'Several words need an exact answer.' },
  { sample: REQUEST_SAMPLES[2], name: 'Detailed', hint: 'Most scope and delivery details are explicit.' },
  { sample: REQUEST_SAMPLES[3], name: 'Tricky', hint: 'A comparison and deadline leave gaps.' },
  { sample: REQUEST_SAMPLES[4], name: 'Prompt injection', hint: 'Check how rules handle hostile instructions.' },
];

export function InputScreen({
  text,
  onTextChange,
  onClear,
  onReview,
  onError,
  useAi = true,
  onUseAiChange,
  onSaveSession,
  onOpenSession,
  mainContentId = 'main-content',
  samplePickerRef,
  error,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const validation = validateInput(sanitizeInput(text));
  const count = text.length;
  const valid = validation.ok;
  const helper = !valid
    ? validation.reason === 'EMPTY'
      ? 'Paste a client request to begin.'
      : validation.reason === 'TOO_SHORT'
        ? 'Add a little more detail before reviewing.'
        : `Over the 8000-character limit by ${count - MAX_INPUT_CHARS}.`
    : '';

  const submit = () => {
    if (!valid) return;
    try {
      onReview(analyzeRules(text));
    } catch (caught) {
      onError(caught instanceof InputError
        ? 'The request could not be reviewed. Check the text and try again.'
        : 'Something went wrong while reviewing the request.');
    }
  };

  return (
    <main id={mainContentId} className="mx-auto w-full max-w-landing flex-1 px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <Card className="p-5 sm:p-7">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-brand-ink">Start a brief</h1>
          <p className="mt-2 max-w-reading text-sm leading-6 text-brand-muted">Paste the client&apos;s request to see what is settled and what still needs a conversation.</p>
          {error && <p role="alert" className="mt-4 rounded-input border border-missing-mark bg-missing-bg px-3 py-2 text-sm font-semibold text-missing-fg">{error}</p>}
          <div className="mt-5">
            <Field id="request-text" label="Client request" description={`${count} / ${MAX_INPUT_CHARS} characters`} error={helper || undefined}>
              <Textarea
                ref={textareaRef}
                value={text}
                onChange={(event) => onTextChange(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') submit();
                }}
                aria-invalid={!valid}
                rows={7}
                className="min-h-48 resize-y"
                placeholder="Paste the message you received"
              />
            </Field>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Switch checked={useAi} onChange={(checked) => onUseAiChange?.(checked)} label="Use AI check" />
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={onClear}>Clear</Button>
              {onSaveSession && <Button variant="secondary" onClick={onSaveSession} disabled={!valid}>Save .json</Button>}
              {onOpenSession && (
                <label className="inline-flex min-h-11 cursor-pointer items-center rounded-input border border-brand-line bg-white px-4 py-2 text-sm font-bold text-brand-ink">
                  Open .json
                  <input
                    type="file"
                    accept=".json,.briefready.json,application/json"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) onOpenSession(file);
                      event.target.value = '';
                    }}
                  />
                </label>
              )}
              <Button onClick={submit} disabled={!valid}>Review request</Button>
            </div>
          </div>
          <p className="mt-2 text-sm text-brand-muted">{copy.aiToggleHelp}</p>
          <Callout title="Privacy" >
            Guest review stores nothing. If enabled, the AI check sends the request to the provider configured for this deployment.
          </Callout>
          <section ref={samplePickerRef} tabIndex={-1} aria-labelledby="sample-heading" className="mt-7 scroll-mt-24">
            <h2 id="sample-heading" className="text-sm font-bold text-brand-ink">Or start from an example</h2>
            <ul aria-label="Sample request guide" className="mt-2 divide-y divide-brand-line border-y border-brand-line">
              {featuredSamples.map(({ sample, name, hint }) => (
                <li key={sample.label}>
                  <button
                    type="button"
                    onClick={() => {
                      onTextChange(sample.text);
                      textareaRef.current?.focus();
                    }}
                    className="flex min-h-16 w-full flex-wrap items-center gap-x-3 gap-y-1 py-3 text-left hover:bg-white"
                  >
                    <span className="shrink-0 font-semibold text-brand-ink">{name}: {sample.label}</span>
                    <span className="text-sm text-brand-muted">{hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </Card>
      </div>
    </main>
  );
}

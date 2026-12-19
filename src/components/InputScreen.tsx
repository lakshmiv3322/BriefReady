import { useRef } from 'react';
import { useState } from 'react';
import { MAX_INPUT_CHARS, MIN_INPUT_CHARS } from '../core/constants.js';
import { analyzeRules, InputError } from '../core/analyze.js';
import { sanitizeInput, validateInput } from '../core/text.js';
import type { Analysis } from '../core/types.js';
import { REQUEST_SAMPLES } from '../core/samples.js';
import { copy } from '../core/copy.js';
import { LandingHero } from './LandingHero.js';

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
}

export function InputScreen({ text, onTextChange, onClear, onReview, onError, useAi = true, onUseAiChange, onSaveSession, onOpenSession, mainContentId = 'main-content' }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const featuredSamples = [
    { ...REQUEST_SAMPLES[0], description: 'Vague', hint: 'Several words need an exact answer.' },
    { ...REQUEST_SAMPLES[2], description: 'Detailed', hint: 'Most scope and delivery details are explicit.' },
    { ...REQUEST_SAMPLES[3], description: 'Tricky', hint: 'A comparison and deadline leave gaps.' },
    { ...REQUEST_SAMPLES[4], description: 'Prompt injection', hint: 'Test how the review handles hostile instructions.' },
  ];

  const validation = validateInput(sanitizeInput(text));
  const count = text.length;
  const overLimit = count > MAX_INPUT_CHARS;
  const invalid = !validation.ok;
  let helper = '';
  if (validation.ok === false) {
    if (validation.reason === 'EMPTY') helper = 'Paste a client request to begin.';
    if (validation.reason === 'TOO_SHORT') helper = 'Add a bit more detail so there is something to review.';
    if (validation.reason === 'TOO_LONG') helper = `Over the 8000-character limit by ${count - MAX_INPUT_CHARS}. Trim the request or paste the key part.`;
  }

  const submit = () => {
    if (invalid || submitting) return;
    setSubmitting(true);
    try {
      const analysis = analyzeRules(text);
      onReview(analysis);
    } catch (error) {
      onError(error instanceof InputError ? 'The request could not be reviewed. Check the text and try again.' : 'Something went wrong while reviewing the request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id={mainContentId} className="mx-auto w-full max-w-landing flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-landing">
        <LandingHero
          onTryExample={() => {
            onTextChange(REQUEST_SAMPLES[0].text);
            textareaRef.current?.focus();
          }}
        />
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">{copy.inputHeading}</h2>
          <p className="mt-3 max-w-reading text-brand-muted">{copy.inputHelper}</p>

          <div className="mt-8">
            <div className="mb-2 rounded-input bg-unclear-bg px-3 py-2 text-sm text-brand-ink">
              <strong>Privacy:</strong> {copy.privacy}
            </div>
            <div aria-label="Sample request guide" className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {featuredSamples.map((sample) => (
                <button
                  type="button"
                  key={sample.label}
                  onClick={() => onTextChange(sample.text)}
                  aria-label={`${sample.description}: ${sample.label}`}
                  className="min-h-24 rounded-card border border-brand-line bg-white p-4 text-left shadow-soft"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-indigo">{sample.description}</span>
                  <span className="mt-2 block font-bold text-brand-ink">{sample.label}</span>
                  <span className="mt-1 block text-xs leading-5 text-brand-muted">{sample.hint}</span>
                </button>
              ))}
            </div>
            <label htmlFor="request-text" className="block text-sm font-bold text-brand-ink">Client request</label>
            <textarea
              ref={textareaRef}
              id="request-text"
              value={text}
              onChange={(event) => onTextChange(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') submit();
              }}
              aria-describedby="request-counter request-helper privacy-note"
              rows={10}
              className="mt-2 min-h-64 w-full resize-y rounded-input border border-brand-line bg-brand-card px-4 py-3 text-brand-ink shadow-soft"
              placeholder=""
            />
            <div className="mt-2 flex items-start justify-between gap-4">
              <p id="request-helper" className="min-h-5 text-sm text-brand-muted" aria-live="polite">{helper}</p>
              <p id="request-counter" className={`shrink-0 text-sm font-semibold ${overLimit ? 'text-missing-fg' : count >= MAX_INPUT_CHARS * 0.9 ? 'text-unclear-fg' : 'text-brand-muted'}`}>
                {count} / {MAX_INPUT_CHARS}
              </p>
            </div>
            <p id="privacy-note" className="sr-only">Private client details should not be pasted.</p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 items-center gap-2 rounded-input border border-brand-line bg-white px-4 py-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={useAi}
                onChange={(event) => onUseAiChange?.(event.target.checked)}
                aria-describedby="ai-toggle-help"
              />
              <span>Use AI check</span>
            </label>
            <button type="button" onClick={submit} disabled={invalid || submitting} aria-describedby="request-helper" className="min-h-11 rounded-input bg-brand-indigo px-5 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
              {copy.primaryButton}
            </button>
            <button type="button" onClick={onClear} className="min-h-11 rounded-input px-4 py-3 font-bold text-brand-muted hover:bg-brand-indigo-soft">
              Clear
            </button>
            {onSaveSession && (
              <button type="button" onClick={onSaveSession} disabled={invalid} className="min-h-11 rounded-input border border-brand-line px-4 py-3 font-bold disabled:opacity-50">
                Save .json
              </button>
            )}
            {onOpenSession && (
              <label className="min-h-11 cursor-pointer rounded-input border border-brand-line px-4 py-3 font-bold">
                Open .json
                <input
                  type="file"
                  accept=".json,.briefready.json,application/json"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void onOpenSession(file);
                    event.target.value = '';
                  }}
                />
              </label>
            )}
          </div>
          <p id="ai-toggle-help" className="mt-2 text-sm text-brand-muted">{copy.aiToggleHelp}</p>
          {text.length > 0 && text.length < MIN_INPUT_CHARS && (
            <p className="mt-3 text-sm text-missing-fg">A little more detail will help.</p>
          )}
        </div>
      </div>
    </main>
  );
}

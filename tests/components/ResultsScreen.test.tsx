import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { ResultsScreen } from '../../src/components/ResultsScreen.js';
import { REQUEST_SAMPLES } from '../../src/core/samples.js';

describe('ResultsScreen', () => {
  it('shows counts and can filter Unclear findings', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    render(<ResultsScreen analysis={analysis} onBack={vi.fn()} onStartOver={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Request review' })).toBeInTheDocument();
    const unclear = screen.getByRole('button', { name: /^Unclear \d+$/ });
    fireEvent.click(unclear);
    expect(unclear).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders original text exactly as highlighted segments', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    render(<ResultsScreen analysis={analysis} onBack={vi.fn()} onStartOver={vi.fn()} />);
    expect(screen.getByTestId('original-text').textContent).toBe(analysis.text);
  });

  it('labels highlighted segments and explains each status', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    render(<ResultsScreen analysis={analysis} onBack={vi.fn()} onStartOver={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Unclear: ASAP' })).toBeInTheDocument();
    expect(screen.getAllByText('Said, but open to more than one reading.').length).toBeGreaterThan(0);
  });

  it('keeps Brief and Questions unavailable while the AI check is running', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    render(<ResultsScreen analysis={analysis} onBack={vi.fn()} onStartOver={vi.fn()} aiState="running" />);
    expect(screen.getByRole('tab', { name: 'Review' })).toBeEnabled();
    expect(screen.getByRole('tab', { name: 'Brief' })).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'Questions' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Skip AI check' })).toBeEnabled();
  });

  it('opens the client-safe Alignment Pack and preserves edits when switching tabs', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    render(<ResultsScreen analysis={analyzeRules(first.text)} onBack={vi.fn()} onStartOver={vi.fn()} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Alignment Pack' }));
    expect(screen.getByRole('tab', { name: 'Alignment Pack' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Confirmed scope' })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(first.text);

    fireEvent.change(screen.getByRole('textbox', { name: 'Pack title' }), {
      target: { value: 'Edited handoff' },
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Review' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Alignment Pack' }));
    expect(screen.getByRole('textbox', { name: 'Pack title' })).toHaveValue('Edited handoff');
  });

  it('shows the Expectation Gap for vague bakery wording', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    render(<ResultsScreen analysis={analyzeRules(first.text)} onBack={vi.fn()} onStartOver={vi.fn()} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Expectation Gap' }));
    expect(screen.getByRole('heading', { name: 'Same words. Different projects.' })).toBeInTheDocument();
    expect(screen.getAllByText('Possible reading 1').length).toBeGreaterThan(0);
    expect(screen.getByText('Tomorrow')).toBeInTheDocument();
    expect(screen.getAllByText('Minimal and spacious').length).toBeGreaterThan(0);
  });

  it('previews illustrative readings when an unclear quote is clicked and links to the full tab', () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    render(<ResultsScreen analysis={analyzeRules(sample.text)} onBack={vi.fn()} onStartOver={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Unclear: ASAP' }));
    expect(screen.getByRole('heading', { name: '3 ways a client might mean this' })).toBeInTheDocument();
    expect(screen.getAllByText('Possible reading 1').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'See full Expectation Gap' }));
    expect(screen.getByRole('tab', { name: 'Expectation Gap' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows kickoff verdict counts and clickable shortcuts', () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    render(<ResultsScreen analysis={analyzeRules(sample.text)} onBack={vi.fn()} onStartOver={vi.fn()} />);

    expect(screen.getByRole('region', { name: 'Kickoff verdict' })).toHaveTextContent(/Not ready for kickoff/);
    fireEvent.click(screen.getByRole('button', { name: /Expectation Gaps/ }));
    expect(screen.getByRole('tab', { name: 'Expectation Gap' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows accepted-candidate and ungrounded-claim counts after model review', () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    render(
      <ResultsScreen
        analysis={analyzeRules(sample.text)}
        onBack={vi.fn()}
        onStartOver={vi.fn()}
        aiState="done"
        aiNotice="AI check: 2 finding candidates accepted after checks · 1 ungrounded claim blocked."
      />,
    );
    expect(screen.getAllByText(/2 finding candidates accepted after checks · 1 ungrounded claim blocked/)).toHaveLength(2);
  });

  it('opens the Kickoff Readiness work queue', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    render(<ResultsScreen analysis={analyzeRules(first.text)} onBack={vi.fn()} onStartOver={vi.fn()} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Kickoff Readiness' }));
    expect(screen.getByRole('heading', { name: 'What needs answering before kickoff' })).toBeInTheDocument();
    expect(screen.getByText('Still open')).toBeInTheDocument();
    expect(screen.getAllByRole('combobox').length).toBeGreaterThan(0);
  });

  it('opens the client reply step and uses the sample without applying it', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    render(<ResultsScreen analysis={analyzeRules(first.text)} onBack={vi.fn()} onStartOver={vi.fn()} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Client reply' }));
    fireEvent.click(screen.getByRole('button', { name: 'Use sample reply' }));
    expect(screen.getByRole('textbox', { name: 'Client reply' })).not.toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: 'Review reply' }));
    expect(screen.getByText(/proposals accepted/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply accepted changes' })).toBeDisabled();
  });

  it('opens the evidence toggle and measured accuracy panel', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    render(<ResultsScreen analysis={analyzeRules(first.text)} onBack={vi.fn()} onStartOver={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Evidence mode' }));
    expect(screen.getByRole('button', { name: 'Evidence mode' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'How accurate is this?' }));
    expect(screen.getByRole('heading', { name: 'How accurate is this?' })).toBeVisible();
  });

  it('shows friendly not-a-request state', () => {
    const analysis = analyzeRules('hello, are you free tomorrow?');
    render(<ResultsScreen analysis={analysis} onBack={vi.fn()} onStartOver={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /doesn't look like a project request yet/i })).toBeInTheDocument();
  });
});

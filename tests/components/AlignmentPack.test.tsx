import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AlignmentPack } from '../../src/components/AlignmentPack.js';
import { analyzeRules } from '../../src/core/analyze.js';
import { REQUEST_SAMPLES } from '../../src/core/samples.js';
import { createEditablePack, mergePackEdits } from '../../src/core/alignmentPack.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AlignmentPack', () => {
  it('uses a descriptive summary for detailed requests', () => {
    const analysis = analyzeRules('Please build a 5-page portfolio website for my photography business.');
    const pack = createEditablePack(analysis);
    expect(pack.summary).toMatch(/5-page|portfolio website|photography/i);
  });
  it('clears evidence for manually edited pack lines', () => {
    const analysis = analyzeRules('Build a 5-page portfolio website.');
    const baseline = createEditablePack(analysis);
    const current = structuredClone(baseline);
    const firstLine = current.scope.flatMap((section) => section.items)[0];
    if (!firstLine) throw new Error('Expected a scope line');
    firstLine.text = 'An entirely new scope line';
    const merged = mergePackEdits(current, baseline, createEditablePack(analysis));
    const mergedLine = merged.scope.flatMap((section) => section.items)
      .find((line) => line.id === firstLine.id);
    expect(mergedLine?.text).toBe('An entirely new scope line');
    expect(mergedLine?.evidence).toEqual([]);
  });
  it('creates an editable client handoff without including the pasted request', () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    const analysis = analyzeRules(sample.text);
    render(
      <AlignmentPack
        analysis={analysis}
        onDirtyChange={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Confirmed scope' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Open decisions' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Priority questions' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Checklist' })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(sample.text);

    fireEvent.change(screen.getByRole('textbox', { name: 'Pack title' }), {
      target: { value: 'Bakery website kickoff' },
    });
    expect(screen.getByRole('textbox', { name: 'Pack title' })).toHaveValue('Bakery website kickoff');
  });

  it('copies the edited handoff without source request text and supports print', async () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const print = vi.fn();
    Object.defineProperty(window, 'print', { configurable: true, value: print });
    render(
      <AlignmentPack
        analysis={analyzeRules(sample.text)}
        onDirtyChange={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );

    await user.clear(screen.getByRole('textbox', { name: 'Priority question 1' }));
    await user.type(screen.getByRole('textbox', { name: 'Priority question 1' }), 'What launch date should we plan for?');
    await user.click(screen.getByRole('button', { name: 'Copy everything' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copied = String(writeText.mock.calls[0]?.[0]);
    expect(copied).toContain('What launch date should we plan for?');
    expect(copied).toContain('## Confirmed scope');
    expect(copied).not.toContain(sample.text);

    await user.click(screen.getByRole('button', { name: 'Print / Save as PDF' }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('keeps handoff edits after analysis updates and exposes source evidence', async () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    const user = userEvent.setup();
    const jump = vi.fn();
    const analysis = analyzeRules(sample.text);
    const view = render(
      <AlignmentPack
        analysis={analysis}
        onDirtyChange={vi.fn()}
        onAnnounce={vi.fn()}
        evidenceMode
        onEvidenceJump={jump}
      />,
    );

    await user.clear(screen.getByRole('textbox', { name: 'Pack title' }));
    await user.type(screen.getByRole('textbox', { name: 'Pack title' }), 'My handoff title');
    await user.clear(screen.getByRole('textbox', { name: 'Priority question 1' }));
    await user.type(screen.getByRole('textbox', { name: 'Priority question 1' }), 'My edited question');
    await user.click(screen.getAllByRole('button', { name: /Request:/i })[0] as HTMLElement);
    expect(jump).toHaveBeenCalled();

    view.rerender(
      <AlignmentPack
        analysis={analyzeRules(`${sample.text}\nAdd a product gallery.`)}
        onDirtyChange={vi.fn()}
        onAnnounce={vi.fn()}
        evidenceMode
        onEvidenceJump={jump}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Pack title' })).toHaveValue('My handoff title');
      expect(screen.getByRole('textbox', { name: 'Priority question 1' })).toHaveValue('My edited question');
    });
  });
});

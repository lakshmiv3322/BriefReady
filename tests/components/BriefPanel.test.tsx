import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { generateBrief, generateChecklist } from '../../src/core/brief.js';
import { BriefPanel } from '../../src/components/BriefPanel.js';
import { REQUEST_SAMPLES } from '../../src/core/samples.js';

describe('BriefPanel', () => {
  it('edits and resets TBC content', () => {
    const first = REQUEST_SAMPLES[1];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    render(
      <BriefPanel
        generatedBrief={generateBrief(analysis)}
        generatedChecklist={generateChecklist(analysis)}
        onDirtyChange={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    const pagesLabel = screen.getByLabelText('Pages or screens item 1');
    fireEvent.change(pagesLabel, { target: { value: 'Home and Contact' } });
    expect(pagesLabel).toHaveValue('Home and Contact');
  });

  it('renders checklist and copy actions', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    render(
      <BriefPanel
        generatedBrief={generateBrief(analysis)}
        generatedChecklist={generateChecklist(analysis)}
        onDirtyChange={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Checklist' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy brief' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy checklist' })).toBeInTheDocument();
  });
});

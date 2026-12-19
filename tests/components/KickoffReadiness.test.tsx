import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KickoffReadiness } from '../../src/components/KickoffReadiness.js';
import { analyzeRules } from '../../src/core/analyze.js';
import { REQUEST_SAMPLES } from '../../src/core/samples.js';

describe('KickoffReadiness', () => {
  it('preserves a selected status when an unrelated analysis update arrives', () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    const view = render(
      <KickoffReadiness
        analysis={analyzeRules(sample.text)}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    const status = screen.getAllByRole('combobox')[0];
    if (!status) throw new Error('Missing tracker status');
    fireEvent.change(status, { target: { value: 'waiting' } });
    expect(status).toHaveValue('waiting');

    view.rerender(
      <KickoffReadiness
        analysis={analyzeRules(`${sample.text}\nThe budget is 40000 rupees.`)}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    expect(screen.getAllByRole('combobox')[0]).toHaveValue('waiting');
  });
  it('lists high-impact open items and updates follow-up status in memory', () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    render(
      <KickoffReadiness
        analysis={analyzeRules(sample.text)}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );

    expect(screen.getByText('Still open')).toBeInTheDocument();
    expect(screen.getByText('Approved here')).toBeInTheDocument();
    expect(screen.queryByText(/readiness score/iu)).not.toBeInTheDocument();

    const status = screen.getAllByRole('combobox')[0];
    if (!status) throw new Error('Missing tracker status');
    fireEvent.change(status, { target: { value: 'waiting' } });
    expect(status).toHaveValue('waiting');
  });

  it('keeps tracker approval separate from review evidence', () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    const analysis = analyzeRules(sample.text);
    render(
      <KickoffReadiness
        analysis={analysis}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );

    const status = screen.getAllByRole('combobox')[0];
    if (!status) throw new Error('Missing tracker status');
    fireEvent.change(status, { target: { value: 'approved' } });
    expect(screen.getByText(/Approved in the tracker only/i)).toBeInTheDocument();
    expect(analysis.findings.some((finding) => finding.status === 'confirmed')).toBe(true);
  });

  it('links a tracker item back to the review finding', () => {
    const sample = REQUEST_SAMPLES[0];
    if (!sample) throw new Error('Missing sample');
    const jump = vi.fn();
    render(
      <KickoffReadiness
        analysis={analyzeRules(sample.text)}
        onJumpToFinding={jump}
        onAnnounce={vi.fn()}
      />,
    );

    fireEvent.click(screen.getAllByRole('button', { name: 'View in review' })[0] as HTMLElement);
    expect(jump).toHaveBeenCalledTimes(1);
  });
});

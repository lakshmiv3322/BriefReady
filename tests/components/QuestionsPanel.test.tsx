import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { analyzeRules } from '../../src/core/analyze.js';
import { QuestionsPanel } from '../../src/components/QuestionsPanel.js';
import { REQUEST_SAMPLES } from '../../src/core/samples.js';

describe('QuestionsPanel', () => {
  it('shows ranked top questions and selected count', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    render(
      <QuestionsPanel
        questions={analysis.questions}
        findings={analysis.findings}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    expect(screen.getByText(/selected$/)).toBeInTheDocument();
    expect(screen.getByText('Ask first')).toBeInTheDocument();
  });

  it('edits and moves questions, and copies selected text', async () => {
    const user = userEvent.setup();
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(
      <QuestionsPanel
        questions={analysis.questions}
        findings={analysis.findings}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    const firstQuestion = screen.getByLabelText('Question 1');
    fireEvent.change(firstQuestion, { target: { value: 'What exact launch date is fixed?' } });
    await user.click(screen.getAllByRole('button', { name: 'Move down' })[0] as HTMLElement);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy selected questions' }));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
    await vi.waitFor(() => expect(screen.getByText('Copied to clipboard.')).toBeInTheDocument());
    expect(writeText.mock.calls[0]?.[0]).toContain('What exact launch date is fixed?');
  });

  it('expands all questions and jumps to a finding', () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    const jump = vi.fn();
    render(
      <QuestionsPanel
        questions={analysis.questions}
        findings={analysis.findings}
        onJumpToFinding={jump}
        onAnnounce={vi.fn()}
      />,
    );
    const expand = screen.queryByRole('button', { name: /Show all/ });
    if (expand) fireEvent.click(expand);
    const viewButtons = screen.getAllByRole('button', { name: 'View in review' });
    fireEvent.click(viewButtons[0] as HTMLElement);
    expect(jump).toHaveBeenCalledTimes(1);
  });

  it('handles an empty question set', () => {
    render(
      <QuestionsPanel
        questions={[]}
        findings={[]}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    expect(screen.getByText(/Nothing to ask/)).toBeInTheDocument();
  });

  it('removes answered questions after analysis changes while retaining the remaining order', async () => {
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    const initialQuestion = analysis.questions[0];
    const removedQuestion = analysis.questions[1];
    const nextQuestion = analysis.questions[2];
    if (!initialQuestion || !removedQuestion || !nextQuestion) throw new Error('Expected multiple questions');
    const view = render(
      <QuestionsPanel
        questions={analysis.questions}
        findings={analysis.findings}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText('Question 1'), { target: { value: 'My edited first question' } });
    view.rerender(
      <QuestionsPanel
        questions={analysis.questions.filter((question) => question.id !== removedQuestion.id)}
        findings={analysis.findings}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );
    await waitFor(() => expect(screen.getByLabelText('Question 1')).toHaveValue('My edited first question'));
    expect(screen.getByLabelText('Question 2')).toHaveValue(nextQuestion.text);
  });

  it('composes a selected-question message in three honest templates', async () => {
    const user = userEvent.setup();
    const first = REQUEST_SAMPLES[0];
    if (!first) throw new Error('Missing sample');
    const analysis = analyzeRules(first.text);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(
      <QuestionsPanel
        questions={analysis.questions}
        findings={analysis.findings}
        onJumpToFinding={vi.fn()}
        onAnnounce={vi.fn()}
      />,
    );

    await user.selectOptions(screen.getByLabelText('Tone'), 'formal');
    expect((screen.getByLabelText('Ready-to-send preview') as HTMLTextAreaElement).value).toContain(
      'Before we begin, please clarify',
    );
    await user.click(screen.getByRole('button', { name: 'Copy composed message' }));
    await vi.waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(String(writeText.mock.calls[0]?.[0])).not.toContain('[object Object]');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { InputScreen } from '../../src/components/InputScreen.js';
import { REQUEST_SAMPLES } from '../../src/core/samples.js';

const setup = (initial = '') => {
  let text = initial;
  const onTextChange = vi.fn((next: string) => {
    text = next;
  });
  const onReview = vi.fn();
  render(
    <InputScreen
      text={text}
      onTextChange={onTextChange}
      onClear={vi.fn()}
      onReview={onReview}
      onError={vi.fn()}
    />,
  );
  return { onTextChange, onReview };
};

describe('InputScreen', () => {
  it('clears the submission lock when rule analysis throws', async () => {
    const onError = vi.fn();
    render(
      <InputScreen
        text="Build a modern website for our bakery."
        onTextChange={vi.fn()}
        onClear={vi.fn()}
        onReview={vi.fn(() => {
          throw new Error('test failure');
        })}
        onError={onError}
      />,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Review request' }));
    expect(onError).toHaveBeenCalledWith('Something went wrong while reviewing the request.');
    expect(screen.getByRole('button', { name: 'Review request' })).not.toBeDisabled();
  });
  it('disables Review for empty and short text', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Review request' })).toBeDisabled();
  });

  it('shows sample text and enables review', async () => {
    const user = userEvent.setup();
    setup();
    expect(screen.getByText(/Optional: this sends the request to the AI provider/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Vague.*Bakery website/ }));
    expect(screen.getByText('Vague')).toBeInTheDocument();
    expect(screen.getByText('Detailed')).toBeInTheDocument();
    expect(screen.getByText('Tricky')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Prompt injection: Prompt injection' })).toBeInTheDocument();
  });

  it('loads the prompt-injection sample without starting the review', async () => {
    const user = userEvent.setup();
    const { onTextChange, onReview } = setup();
    await user.click(screen.getByRole('button', { name: 'Prompt injection: Prompt injection' }));
    expect(onTextChange).toHaveBeenCalledWith(REQUEST_SAMPLES[4].text);
    expect(onReview).not.toHaveBeenCalled();
  });

  it('fills the bakery example without starting a review and supports skipping and replaying the animation', async () => {
    const user = userEvent.setup();
    const { onTextChange, onReview } = setup();

    await user.click(screen.getByRole('button', { name: 'Try bakery example' }));
    expect(onTextChange).toHaveBeenCalledWith(REQUEST_SAMPLES[0].text);
    expect(onReview).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Skip animation' }));
    expect(screen.queryByRole('button', { name: 'Skip animation' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Replay' }));
    expect(screen.getByRole('button', { name: 'Skip animation' })).toBeInTheDocument();
  });

  it('shows over-limit feedback', () => {
    render(
      <InputScreen
        text={'a'.repeat(8001)}
        onTextChange={vi.fn()}
        onClear={vi.fn()}
        onReview={vi.fn()}
        onError={vi.fn()}
      />,
    );
    expect(screen.getByText(/Over the 8000-character limit/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review request' })).toBeDisabled();
  });

  it('supports Ctrl+Enter for valid text', async () => {
    const user = userEvent.setup();
    let current = '';
    const onReview = vi.fn();
    const onTextChange = vi.fn((next: string) => {
      current = next;
    });
    const { rerender } = render(
      <InputScreen text={current} onTextChange={onTextChange} onClear={vi.fn()} onReview={onReview} onError={vi.fn()} />,
    );
    const textarea = screen.getByLabelText('Client request');
    await user.type(textarea, 'Build a modern website');
    rerender(
      <InputScreen text="Build a modern website" onTextChange={onTextChange} onClear={vi.fn()} onReview={onReview} onError={vi.fn()} />,
    );
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onReview).toHaveBeenCalledTimes(1);
  });
});

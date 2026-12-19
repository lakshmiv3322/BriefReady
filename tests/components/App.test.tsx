import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App.js';
import { copy } from '../../src/core/copy.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

beforeEach(() => {
  window.history.replaceState({}, '', '/app');
});

describe('App AI review flow', () => {
  it('shows candidate acceptance and blocked-claim counts after an empty AI response', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ok: true,
      provider: 'test',
      findings: [],
    }))));
    render(<App />);
    await user.type(screen.getByLabelText('Client request'), 'Build a modern website');
    await user.click(screen.getByRole('button', { name: 'Review request' }));

    expect(await screen.findAllByText(/AI check: 0 finding candidates accepted after checks · 0 ungrounded claims blocked/)).not.toHaveLength(0);
    expect(screen.getByText('AI-checked')).toBeInTheDocument();
  });

  it('shows a calm notice when the deployment has AI disabled', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ok: false,
      code: 'DISABLED',
    }))));
    render(<App />);
    await user.type(screen.getByLabelText('Client request'), 'Build a modern website');
    await user.click(screen.getByRole('button', { name: 'Review request' }));

    expect(await screen.findAllByText(copy.aiOff)).not.toHaveLength(0);
    expect(screen.getByText('Rule-based review')).toBeInTheDocument();
  });

  it('explains a configured model error while keeping the rule-based review available', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ok: false,
      code: 'AI_MODEL',
    }))));
    render(<App />);
    await user.type(screen.getByLabelText('Client request'), 'Build a modern website');
    await user.click(screen.getByRole('button', { name: 'Review request' }));

    expect(await screen.findAllByText(copy.aiFailure.AI_MODEL)).not.toHaveLength(0);
    expect(screen.getByText('Rule-based review')).toBeInTheDocument();
  });

  it('explains a model JSON-schema mismatch while keeping the rule-based review available', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ok: false,
      code: 'AI_SCHEMA',
    }))));
    render(<App />);
    await user.type(screen.getByLabelText('Client request'), 'Build a modern website');
    await user.click(screen.getByRole('button', { name: 'Review request' }));

    expect(await screen.findAllByText(copy.aiFailure.AI_SCHEMA)).not.toHaveLength(0);
    expect(screen.getByText('Rule-based review')).toBeInTheDocument();
  });

  it('keeps the skip notice when the aborted request settles', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }),
    ));

    render(<App />);
    await user.type(screen.getByLabelText('Client request'), 'Build a modern website');
    await user.click(screen.getByRole('button', { name: 'Review request' }));
    await user.click(await screen.findByRole('button', { name: 'Skip AI check' }));

    expect(await screen.findAllByText('AI check skipped. Showing the rule-based review.')).not.toHaveLength(0);
    await waitFor(() => {
      expect(screen.queryByText("The AI check couldn't finish, so this is the rule-based review.")).not.toBeInTheDocument();
    });
  });

  it('ignores a late AI response after the user starts over', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn((_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }),
    ));

    render(<App />);
    await user.type(screen.getByLabelText('Client request'), 'Build a modern website');
    await user.click(screen.getByRole('button', { name: 'Review request' }));
    await user.click(screen.getByRole('button', { name: 'More' }));
    await user.click(screen.getByRole('menuitem', { name: 'Start over' }));
    expect(screen.getByRole('heading', { name: 'Start a brief' })).toBeInTheDocument();
  });
});

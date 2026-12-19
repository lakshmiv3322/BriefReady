import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../../src/App.js';
import evaluationSummary from '../../src/data/evaluation-summary.json';

afterEach(() => {
  window.history.replaceState({}, '', '/');
});

describe('application routes', () => {
  it('serves workspace deep links and retains in-memory request while navigating', async () => {
    window.history.replaceState({}, '', '/app');
    const user = userEvent.setup();
    render(<App />);
    const request = 'Build a website for a local bakery with online ordering.';
    await user.type(screen.getByLabelText('Client request'), request);
    await user.click(screen.getByRole('link', { name: 'Accuracy' }));
    expect(await screen.findByRole('heading', { name: 'Measured accuracy' })).toBeInTheDocument();
    expect(document.title).toBe('Measured accuracy | BriefReady');
    await user.click(screen.getByRole('link', { name: 'Open the app' }));
    expect(screen.getByLabelText('Client request')).toHaveValue(request);
  });

  it('renders measured values directly from the evaluation summary', async () => {
    window.history.replaceState({}, '', '/accuracy');
    render(<App />);
    expect(await screen.findByText(`Synthetic evaluation · ${evaluationSummary.dev.caseCount} request cases`)).toBeInTheDocument();
    expect(screen.getAllByText(`${(evaluationSummary.dev.falseConfirmRate * 100).toFixed(1)}%`).length).toBeGreaterThan(0);
  });

  it('renders the privacy route and a friendly unknown-route page', async () => {
    window.history.replaceState({}, '', '/privacy');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Your request stays yours' })).toBeInTheDocument();
  });

  it('renders a friendly unknown-route page with workspace navigation', async () => {
    window.history.replaceState({}, '', '/not-a-route');
    render(<App />);
    expect(await screen.findByRole('heading', { name: "That page isn't here" })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open workspace' })).toHaveAttribute('href', '/app');
  });
});

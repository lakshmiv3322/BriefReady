import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('App', () => {
  it('renders the BriefReady heading', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Turn a vague client message into a clear brief.' })).toBeInTheDocument();
  });
});

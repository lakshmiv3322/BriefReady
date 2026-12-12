import { describe, expect, it, vi } from 'vitest';
import { copyText } from '../../src/lib/clipboard.js';
import { downloadMarkdown } from '../../src/lib/download.js';

describe('copyText', () => {
  it('uses navigator clipboard when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    await expect(copyText('Brief text')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('Brief text');
  });

  it('falls back to execCommand', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    document.execCommand = vi.fn().mockReturnValue(true);
    await expect(copyText('Fallback text')).resolves.toBe(true);
  });
});

describe('downloadMarkdown', () => {
  it('creates a briefready markdown filename', () => {
    const revoke = vi.fn();
    const create = vi.fn(() => 'blob:test');
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: create });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    downloadMarkdown('# Project brief');
    expect(create).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revoke).toHaveBeenCalledWith('blob:test');
  });
});

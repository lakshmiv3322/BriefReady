import { describe, expect, it } from 'vitest';

function luminance(hex: string): number {
  const values = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map((value) => Number.parseInt(value, 16) / 255) ?? [];
  const [r = 0, g = 0, b = 0] = values;
  const channels = [r, g, b].map((value) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}

function contrast(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Phase 13 colour contrast', () => {
  it('passes AA for status text and tinted backgrounds', () => {
    expect(contrast('#166534', '#DCFCE7')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#92400E', '#FEF3C7')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#B91C1C', '#FEE2E2')).toBeGreaterThanOrEqual(4.5);
  });

  it('passes AA for primary text pairs', () => {
    expect(contrast('#0F1B3D', '#F3F6FD')).toBeGreaterThanOrEqual(7);
    expect(contrast('#475569', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#4338CA', '#E0E7FF')).toBeGreaterThanOrEqual(4.5);
  });
});

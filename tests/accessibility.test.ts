import { describe, expect, it } from 'vitest';

function luminance(hex: string): number {
  const values = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map((value) => Number.parseInt(value, 16) / 255) ?? [];
  const [r = 0, g = 0, b = 0] = values;
  const channels = [r, g, b].map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}

function contrast(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

const textPairs: Array<[string, string, string, number]> = [
  ['primary ink on archival paper', '#0F1B3D', '#FAF9F6', 16.03],
  ['primary ink on white surface', '#0F1B3D', '#FFFFFF', 16.87],
  ['display ink on archival paper', '#14181F', '#FAF9F6', 16.90],
  ['muted text on archival paper', '#475569', '#FAF9F6', 7.20],
  ['muted text on white surface', '#475569', '#FFFFFF', 7.58],
  ['indigo text on archival paper', '#4338CA', '#FAF9F6', 7.51],
  ['indigo text on white surface', '#4338CA', '#FFFFFF', 7.90],
  ['indigo text on soft indigo', '#4338CA', '#E0E7FF', 6.41],
  ['white text on indigo action', '#FFFFFF', '#4338CA', 7.90],
  ['white text on navy footer', '#FFFFFF', '#0F1B3D', 16.87],
  ['confirmed text on confirmed background', '#166534', '#DCFCE7', 6.49],
  ['unclear text on unclear background', '#92400E', '#FEF3C7', 6.37],
  ['unclear text on amber mark', '#92400E', '#FDE68A', 5.69],
  ['missing text on missing background', '#B91C1C', '#FEE2E2', 5.30],
  ['confirmed text on white surface', '#166534', '#FFFFFF', 7.13],
  ['unclear text on white surface', '#92400E', '#FFFFFF', 7.09],
  ['missing text on white surface', '#B91C1C', '#FFFFFF', 6.47],
  ['white text on danger action', '#FFFFFF', '#B91C1C', 6.47],
  ['primary ink on confirmed background', '#0F1B3D', '#DCFCE7', 15.36],
  ['primary ink on unclear background', '#0F1B3D', '#FEF3C7', 15.15],
  ['primary ink on missing background', '#0F1B3D', '#FEE2E2', 13.81],
  ['primary ink on indigo highlight', '#0F1B3D', '#E0E7FF', 13.70],
];

describe('Editorial Brief colour contrast', () => {
  it.each(textPairs)('%s meets AA and the planned contrast ratio', (_label, foreground, background, expected) => {
    const ratio = contrast(foreground, background);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeCloseTo(expected, 1);
  });

  it('keeps primary ink above the 7:1 target on all main surfaces', () => {
    expect(contrast('#0F1B3D', '#FAF9F6')).toBeGreaterThanOrEqual(7);
    expect(contrast('#0F1B3D', '#FFFFFF')).toBeGreaterThanOrEqual(7);
  });
});

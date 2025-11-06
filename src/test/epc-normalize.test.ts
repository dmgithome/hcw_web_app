import { describe, it, expect } from 'vitest';
import { normalizeEpc } from '@/utils/epc';

describe('normalizeEpc - two valid formats only', () => {
  it('format A: 000000 + 18 digits -> strip 6 zeros', () => {
    expect(normalizeEpc('000000202409051642250145')).toBe('202409051642250145');
  });

  it('format B: 18 digits + 00 -> strip trailing 00', () => {
    expect(normalizeEpc('20240905164225014500')).toBe('202409051642250145');
  });

  it('others: return original value unchanged', () => {
    // both prefix 6 zeros and trailing 00 -> not a valid A/B strictly
    const s1 = '00000020240905164225014500';
    expect(normalizeEpc(s1)).toBe(s1);

    // plain 18 digits -> unchanged
    const s2 = '202409051642250145';
    expect(normalizeEpc(s2)).toBe(s2);

    // leading/trailing whitespace should be preserved
    const s3 = ' 000000202409051642250145 ';
    expect(normalizeEpc(s3)).toBe(s3);
  });
});


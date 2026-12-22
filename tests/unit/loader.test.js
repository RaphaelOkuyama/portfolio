import { describe, it, expect } from 'vitest';
import { loaderProgress, LOADER_MIN_MS } from '../../src/lib/loader';

describe('loaderProgress', () => {
  it.each([
    [0, 0],
    [LOADER_MIN_MS / 2, 0.5],
    [LOADER_MIN_MS, 1],
    [LOADER_MIN_MS * 10, 1],
  ])('%i ms → %s', (elapsed, expected) => {
    expect(loaderProgress(elapsed)).toBeCloseTo(expected, 6);
  });

  it('com movimento reduzido fecha na hora', () => {
    expect(loaderProgress(0, 0)).toBe(1);
  });
});

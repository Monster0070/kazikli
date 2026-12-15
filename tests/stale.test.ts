import { it, expect } from 'vitest';
import { isStale } from '../src/lib/stale';

const now = new Date('2026-12-16T12:00:00Z');
it('14 days is fresh, 14 days + 1h is stale', () => {
  expect(isStale('2026-12-02T12:00:00Z', now)).toBe(false);
  expect(isStale('2026-12-02T11:00:00Z', now)).toBe(true);
});

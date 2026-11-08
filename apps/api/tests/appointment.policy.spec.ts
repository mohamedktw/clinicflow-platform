import { describe, expect, it } from 'vitest';
import { assertCancellationAllowed, assertWithinProviderWindow, intervalsOverlap } from '../src/modules/appointments/appointment.policy.js';

describe('appointment domain policies', () => {
  it('treats adjacent appointments as non-overlapping', () => {
    expect(intervalsOverlap(new Date('2026-12-01T10:00:00Z'), new Date('2026-12-01T10:30:00Z'),
      new Date('2026-12-01T10:30:00Z'), new Date('2026-12-01T11:00:00Z'))).toBe(false);
  });
  it('detects a real overlap', () => {
    expect(intervalsOverlap(new Date('2026-12-01T10:00:00Z'), new Date('2026-12-01T11:00:00Z'),
      new Date('2026-12-01T10:30:00Z'), new Date('2026-12-01T11:30:00Z'))).toBe(true);
  });
  it('rejects a booking that extends past the provider window', () => {
    expect(() => assertWithinProviderWindow(16 * 60 + 30, 17 * 60 + 30, 9 * 60, 17 * 60)).toThrowError();
  });
  it('enforces the cancellation cutoff', () => {
    const now = new Date('2026-12-01T10:00:00Z');
    expect(() => assertCancellationAllowed(new Date('2026-12-02T09:00:00Z'), now)).toThrowError();
    expect(() => assertCancellationAllowed(new Date('2026-12-02T11:00:00Z'), now)).not.toThrow();
  });
});

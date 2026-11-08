import { describe, expect, it } from 'vitest';
import { DateTime } from 'luxon';

describe('time-zone assumptions', () => {
  it('uses different UTC offsets before and after the Toronto spring DST transition', () => {
    const winter = DateTime.fromISO('2026-02-01T09:00:00', { zone: 'America/Toronto' });
    const summer = DateTime.fromISO('2026-07-01T09:00:00', { zone: 'America/Toronto' });
    expect(winter.offset).toBe(-300);
    expect(summer.offset).toBe(-240);
  });
});

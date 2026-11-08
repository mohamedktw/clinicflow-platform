import { describe, expect, it } from 'vitest';
import { listAppointmentsSchema } from '../src/modules/appointments/appointment.schemas.js';

describe('appointment pagination contract', () => {
  it('defaults to the first page and twenty records', () => {
    expect(listAppointmentsSchema.parse({})).toMatchObject({ page: 1, pageSize: 20 });
  });
  it('rejects page sizes above the API limit', () => {
    expect(() => listAppointmentsSchema.parse({ page: 1, pageSize: 101 })).toThrow();
  });
});

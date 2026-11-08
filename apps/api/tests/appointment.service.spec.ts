import { describe, expect, it, vi } from 'vitest';
import { AppointmentService } from '../src/modules/appointments/appointment.service.js';

// Domain-level contract tests are kept separate from database integration tests.
describe('AppointmentService input rules', () => {
  it('rejects a booking that starts in the past before opening a transaction', async () => {
    const service = new AppointmentService();
    await expect(service.create('customer-1', {
      providerId: 'provider-1', serviceId: 'service-1',
      startsAt: '2020-01-01T10:00:00.000Z', timezone: 'America/Toronto', idempotencyKey: 'idempotency-key-123',
    }, 'request-1')).rejects.toMatchObject({ code: 'START_MUST_BE_FUTURE', statusCode: 400 });
  });
});

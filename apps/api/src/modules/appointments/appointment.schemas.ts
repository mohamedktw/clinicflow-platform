import { z } from 'zod';

export const createAppointmentSchema = z.object({
  providerId: z.string().min(1),
  serviceId: z.string().min(1),
  startsAt: z.string().datetime({ offset: true }),
  timezone: z.string().min(1),
  idempotencyKey: z.string().min(12).max(120),
});
export const cancelAppointmentSchema = z.object({
  reason: z.string().trim().min(3).max(300),
  expectedVersion: z.number().int().positive(),
});
export const listAppointmentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW']).optional(),
  providerId: z.string().optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
});

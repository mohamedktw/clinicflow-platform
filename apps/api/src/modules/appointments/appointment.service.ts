import { createHash } from 'node:crypto';
import { Prisma, type Appointment } from '@prisma/client';
import { DateTime } from 'luxon';
import { prisma } from '../../db/prisma.js';
import { AppError } from '../../common/errors/app-error.js';
import { writeAudit } from '../audit/audit.service.js';
import { assertCancellationAllowed, assertWithinProviderWindow } from './appointment.policy.js';

export interface CreateAppointmentInput {
  providerId: string; serviceId: string; startsAt: string; timezone: string; idempotencyKey: string;
}

export class AppointmentService {
  async create(customerId: string, input: CreateAppointmentInput, requestId: string): Promise<Appointment> {
    const startsAt = new Date(input.startsAt);
    if (!Number.isFinite(startsAt.getTime()) || startsAt <= new Date()) {
      throw new AppError(400, 'Appointment must start in the future', 'START_MUST_BE_FUTURE');
    }
    if (!DateTime.now().setZone(input.timezone).isValid) {
      throw new AppError(400, 'A valid IANA time zone is required', 'INVALID_TIMEZONE');
    }
    const payloadHash = createHash('sha256').update(JSON.stringify({ ...input, idempotencyKey: undefined })).digest('hex');
    try {
      return await prisma.$transaction(async (tx) => {
        const existingKey = await tx.idempotencyKey.findUnique({ where: { key: input.idempotencyKey } });
        if (existingKey) {
          if (existingKey.requestHash !== payloadHash) throw new AppError(409, 'Idempotency key was used for a different request', 'IDEMPOTENCY_CONFLICT');
          return existingKey.response as unknown as Appointment;
        }
        const [provider, service, providerService] = await Promise.all([
          tx.provider.findUnique({ where: { id: input.providerId } }),
          tx.service.findUnique({ where: { id: input.serviceId } }),
          tx.providerService.findUnique({ where: { providerId_serviceId: { providerId: input.providerId, serviceId: input.serviceId } } }),
        ]);
        if (!provider?.isActive || !service?.isActive || !providerService) throw new AppError(404, 'Provider or service is not available', 'SERVICE_UNAVAILABLE');
        const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
        const localStart = DateTime.fromJSDate(startsAt, { zone: provider.timezone });
        const localEnd = DateTime.fromJSDate(endsAt, { zone: provider.timezone });
        if (!localStart.isValid || !localEnd.isValid) {
          throw new AppError(400, 'Provider has an invalid time-zone configuration', 'INVALID_PROVIDER_TIMEZONE');
        }
        const startMinute = localStart.hour * 60 + localStart.minute;
        const endMinute = localEnd.hour * 60 + localEnd.minute;
        const schedule = await tx.providerAvailability.findFirst({ where: {
          providerId: provider.id, dayOfWeek: localStart.weekday % 7,
          startMinute: { lte: startMinute }, endMinute: { gte: endMinute },
          effectiveFrom: { lte: localStart.endOf('day').toUTC().toJSDate() },
          OR: [{ effectiveTo: null }, { effectiveTo: { gte: localStart.startOf('day').toUTC().toJSDate() } }],
        } });
        if (!localStart.isValid || !localEnd.isValid || localStart.toISODate() !== localEnd.toISODate() ||
            localStart.offset !== localEnd.offset || !schedule) {
          throw new AppError(400, 'The selected time is outside provider availability', 'OUTSIDE_AVAILABILITY');
        }
        assertWithinProviderWindow(startMinute, endMinute, schedule.startMinute, schedule.endMinute);
        const conflict = await tx.appointment.findFirst({ where: {
          providerId: input.providerId, status: 'CONFIRMED', startsAt: { lt: endsAt }, endsAt: { gt: startsAt },
        } });
        if (conflict) throw new AppError(409, 'The selected time is no longer available', 'BOOKING_CONFLICT');
        const appointment = await tx.appointment.create({ data: {
          customerId, providerId: input.providerId, serviceId: input.serviceId,
          startsAt, endsAt, timezone: input.timezone,
        } });
        await writeAudit(tx, { actorId: customerId, entityType: 'Appointment', entityId: appointment.id,
          action: 'APPOINTMENT_CREATED', metadata: { startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), timezone: input.timezone }, requestId });
        await tx.idempotencyKey.create({ data: {
          key: input.idempotencyKey, requestHash: payloadHash, response: appointment as unknown as Prisma.InputJsonValue,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        } });
        return appointment;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      const candidate = error as { code?: string; message?: string };
      if (candidate.code === 'P2034' || candidate.message?.includes('appointment_provider_no_active_overlap')) {
        throw new AppError(409, 'The selected time was booked by another request', 'BOOKING_CONFLICT');
      }
      throw error;
    }
  }

  async cancel(id: string, actorId: string, actorRole: string, reason: string, expectedVersion: number, requestId: string): Promise<Appointment> {
    return prisma.$transaction(async (tx) => {
      const current = await tx.appointment.findUnique({ where: { id } });
      if (!current) throw new AppError(404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');
      if (actorRole !== 'STAFF' && current.customerId !== actorId) {
        throw new AppError(403, 'You can only cancel your own appointment', 'FORBIDDEN');
      }
      if (current.status !== 'CONFIRMED') throw new AppError(409, 'Only confirmed appointments can be cancelled', 'INVALID_STATUS');
      if (current.version !== expectedVersion) throw new AppError(409, 'Appointment changed; refresh and try again', 'VERSION_CONFLICT');
      assertCancellationAllowed(current.startsAt);
      const updated = await tx.appointment.update({
        where: { id }, data: { status: 'CANCELLED', cancellationReason: reason, version: { increment: 1 } },
      });
      await writeAudit(tx, { actorId, entityType: 'Appointment', entityId: id, action: 'APPOINTMENT_CANCELLED',
        metadata: { reason, previousVersion: current.version, newVersion: updated.version }, requestId });
      return updated;
    });
  }

  async list(input: { page: number; pageSize: number; status?: string; providerId?: string; from?: string; to?: string }, actorId: string, role: string) {
    const where: Prisma.AppointmentWhereInput = {
      ...(input.status ? { status: input.status as never } : {}),
      ...(input.providerId ? { providerId: input.providerId } : {}),
      ...(input.from || input.to ? { startsAt: { ...(input.from ? { gte: new Date(input.from) } : {}), ...(input.to ? { lte: new Date(input.to) } : {}) } } : {}),
    };
    if (role === 'CUSTOMER') where.customerId = actorId;
    if (role === 'PROVIDER') where.provider = { userId: actorId };
    const [items, total] = await prisma.$transaction([
      prisma.appointment.findMany({ where, orderBy: { startsAt: 'asc' }, skip: (input.page - 1) * input.pageSize, take: input.pageSize,
        include: { customer: { select: { id: true, displayName: true, email: true } }, service: true } }),
      prisma.appointment.count({ where }),
    ]);
    return { items, total, page: input.page, pageSize: input.pageSize, totalPages: Math.ceil(total / input.pageSize) };
  }
}

import { DateTime } from 'luxon';
import { prisma } from '../../db/prisma.js';
import { AppError } from '../../common/errors/app-error.js';

export interface AvailableSlot { startsAt: string; endsAt: string; timezone: string; }

/**
 * Builds 30-minute slots using the provider's local schedule, then returns UTC instants.
 * `date` is interpreted in the provider's time zone; `timezone` is the requested display zone.
 */
export class AvailabilityService {
  async getSlots(providerId: string, date: string, timezone: string): Promise<AvailableSlot[]> {
    const provider = await prisma.provider.findUnique({ where: { id: providerId } });
    if (!provider?.isActive) throw new AppError(404, 'Provider not found', 'PROVIDER_NOT_FOUND');
    const day = DateTime.fromISO(date, { zone: provider.timezone });
    if (!day.isValid || day.toISODate() !== date || !DateTime.now().setZone(timezone).isValid) {
      throw new AppError(400, 'Invalid date or time zone', 'INVALID_DATE');
    }
    const weekday = day.weekday % 7; // Prisma schedule: 0 = Sunday, 1 = Monday, ...
    const schedules = await prisma.providerAvailability.findMany({
      where: {
        providerId,
        dayOfWeek: weekday,
        effectiveFrom: { lte: day.endOf('day').toUTC().toJSDate() },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: day.startOf('day').toUTC().toJSDate() } }],
      },
    });
    const busy = await prisma.appointment.findMany({
      where: {
        providerId,
        status: 'CONFIRMED',
        startsAt: { lt: day.endOf('day').toUTC().toJSDate() },
        endsAt: { gt: day.startOf('day').toUTC().toJSDate() },
      },
      select: { startsAt: true, endsAt: true },
    });
    const slots: AvailableSlot[] = [];
    for (const schedule of schedules) {
      for (let minute = schedule.startMinute; minute + 30 <= schedule.endMinute; minute += 30) {
        const localStart = day.startOf('day').plus({ minutes: minute });
        const localEnd = localStart.plus({ minutes: 30 });
        // Skip invalid wall-clock times and slots crossing a daylight-saving offset change.
        if (!localStart.isValid || !localEnd.isValid || localStart.offset !== localEnd.offset) continue;
        const start = localStart.toUTC();
        const end = localEnd.toUTC();
        const overlaps = busy.some((item) => start.toJSDate() < item.endsAt && end.toJSDate() > item.startsAt);
        if (!overlaps) slots.push({ startsAt: start.toISO()!, endsAt: end.toISO()!, timezone });
      }
    }
    return slots;
  }
}

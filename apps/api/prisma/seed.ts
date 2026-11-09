import dotenv from 'dotenv';
import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DateTime } from 'luxon';

dotenv.config();
const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_STAFF_EMAIL ?? 'staff@clinicflow.local';
  const password = process.env.SEED_STAFF_PASSWORD ?? 'ChangeMe-Local-Only-123!';
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: UserRole.STAFF, isActive: true },
    create: { email, passwordHash, displayName: 'ClinicFlow Staff', role: UserRole.STAFF },
  });

  const providerUser = await prisma.user.upsert({
    where: { email: 'provider@clinicflow.local' },
    update: {},
    create: {
      email: 'provider@clinicflow.local',
      passwordHash,
      displayName: 'Dr. Morgan Lee',
      role: UserRole.PROVIDER,
    },
  });
  const provider = await prisma.provider.upsert({
    where: { userId: providerUser.id },
    update: {},
    create: { userId: providerUser.id, timezone: 'America/Toronto' },
  });
  const service = await prisma.service.upsert({
    where: { id: 'general-consultation' },
    update: {},
    create: { id: 'general-consultation', name: 'General consultation', durationMin: 30 },
  });
  await prisma.providerService.upsert({
    where: { providerId_serviceId: { providerId: provider.id, serviceId: service.id } },
    update: { priceCents: 8500 },
    create: { providerId: provider.id, serviceId: service.id, priceCents: 8500 },
  });
  for (const dayOfWeek of [1, 2, 3, 4, 5]) {
    const existingSchedule = await prisma.providerAvailability.findFirst({
      where: { providerId: provider.id, dayOfWeek, startMinute: 9 * 60, endMinute: 17 * 60, effectiveTo: null },
    });
    if (!existingSchedule) {
      await prisma.providerAvailability.create({
        data: { providerId: provider.id, dayOfWeek, startMinute: 9 * 60, endMinute: 17 * 60 },
      });
    }
  }
  // Stable identifiers make repeat seeding safe without restoring cancelled bookings.
  const customer = await prisma.user.upsert({
    where: { email: 'alex.demo@clinicflow.local' }, update: {},
    create: { email: 'alex.demo@clinicflow.local', displayName: 'Alex Taylor (demo)', passwordHash, role: UserRole.CUSTOMER },
  });
  let day = DateTime.now().setZone(provider.timezone).plus({ days: 2 }).startOf('day');
  for (let index = 0; index < 3; index++) {
    while (day.weekday > 5) day = day.plus({ days: 1 });
    const startsAt = day.set({ hour: 10 }).toUTC();
    const id = `demo-appointment-${index + 1}`;
    const existing = await prisma.appointment.findUnique({ where: { id } });
    const conflict = await prisma.appointment.findFirst({ where: { providerId: provider.id, status: 'CONFIRMED',
      startsAt: { lt: startsAt.plus({ minutes: 30 }).toJSDate() }, endsAt: { gt: startsAt.toJSDate() } } });
    if (!existing && !conflict) await prisma.appointment.create({ data: {
      id, customerId: customer.id, providerId: provider.id, serviceId: service.id,
      startsAt: startsAt.toJSDate(), endsAt: startsAt.plus({ minutes: 30 }).toJSDate(), timezone: provider.timezone,
    } });
    day = day.plus({ days: 1 });
  }
  console.log(`Seeded local staff account: ${email}`);
}

main().finally(async () => prisma.$disconnect());

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "UserRole" AS ENUM ('CUSTOMER', 'PROVIDER', 'STAFF');
CREATE TYPE "AppointmentStatus" AS ENUM ('CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');

CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "role" "UserRole" NOT NULL DEFAULT 'CUSTOMER',
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "Provider" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL UNIQUE REFERENCES "User"("id"),
  "timezone" TEXT NOT NULL DEFAULT 'America/Toronto',
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE "Service" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "durationMin" INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE "ProviderService" (
  "providerId" TEXT NOT NULL REFERENCES "Provider"("id"),
  "serviceId" TEXT NOT NULL REFERENCES "Service"("id"),
  "priceCents" INTEGER NOT NULL,
  PRIMARY KEY ("providerId", "serviceId")
);
CREATE TABLE "ProviderAvailability" (
  "id" TEXT PRIMARY KEY,
  "providerId" TEXT NOT NULL REFERENCES "Provider"("id"),
  "dayOfWeek" INTEGER NOT NULL,
  "startMinute" INTEGER NOT NULL,
  "endMinute" INTEGER NOT NULL,
  "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "effectiveTo" TIMESTAMP(3)
);
CREATE TABLE "Appointment" (
  "id" TEXT PRIMARY KEY,
  "customerId" TEXT NOT NULL REFERENCES "User"("id"),
  "providerId" TEXT NOT NULL REFERENCES "Provider"("id"),
  "serviceId" TEXT NOT NULL REFERENCES "Service"("id"),
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "timezone" TEXT NOT NULL,
  "status" "AppointmentStatus" NOT NULL DEFAULT 'CONFIRMED',
  "version" INTEGER NOT NULL DEFAULT 1,
  "cancellationReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "IdempotencyKey" (
  "key" TEXT PRIMARY KEY,
  "requestHash" TEXT NOT NULL,
  "response" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "AuditEvent" (
  "id" TEXT PRIMARY KEY,
  "actorId" TEXT REFERENCES "User"("id"),
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "metadata" JSONB NOT NULL,
  "requestId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "ProviderAvailability_providerId_dayOfWeek_effectiveFrom_idx" ON "ProviderAvailability"("providerId", "dayOfWeek", "effectiveFrom");
CREATE UNIQUE INDEX "ProviderAvailability_providerId_dayOfWeek_startMinute_endMinute_effectiveFrom_key" ON "ProviderAvailability"("providerId", "dayOfWeek", "startMinute", "endMinute", "effectiveFrom");
CREATE INDEX "Appointment_providerId_startsAt_status_idx" ON "Appointment"("providerId", "startsAt", "status");
CREATE INDEX "Appointment_customerId_startsAt_idx" ON "Appointment"("customerId", "startsAt");
CREATE INDEX "Appointment_status_startsAt_idx" ON "Appointment"("status", "startsAt");
CREATE INDEX "AuditEvent_entityType_entityId_createdAt_idx" ON "AuditEvent"("entityType", "entityId", "createdAt");
CREATE INDEX "AuditEvent_actorId_createdAt_idx" ON "AuditEvent"("actorId", "createdAt");
CREATE INDEX "IdempotencyKey_expiresAt_idx" ON "IdempotencyKey"("expiresAt");

-- Database-level guard: application checks improve error messages, but this constraint
-- is what prevents overlapping active bookings when two requests race concurrently.
ALTER TABLE "Appointment"
  ADD CONSTRAINT "appointment_provider_no_active_overlap"
  EXCLUDE USING gist (
    "providerId" WITH =,
    tsrange("startsAt", "endsAt", '[)') WITH &&
  ) WHERE ("status" = 'CONFIRMED');

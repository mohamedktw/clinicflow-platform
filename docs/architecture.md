# Architecture

## Context

ClinicFlow is a modular monolith. The Angular client communicates with a versioned Express API; the API owns authorization, validation, domain rules, and persistence. PostgreSQL is the source of truth.

## Main boundaries

- `appointments`: booking lifecycle, cancellation, list/search, idempotency.
- `availability`: provider weekly schedules and time-zone conversion.
- `auth`: password verification and signed access tokens (development implementation).
- `audit`: append-only records for important actions.

## Booking write path

1. Validate the body and authenticated actor.
2. Normalize the requested instant to UTC while retaining the IANA time-zone identifier for display/audit context.
3. Calculate the end time from the service duration.
4. Check provider/service state and business rules.
5. In one database transaction, check the idempotency key, check the visible conflict window, create the appointment, write the audit event, and persist the idempotent response.
6. PostgreSQL's exclusion constraint is the final concurrency guard against overlapping active appointments. Application-level checks alone are not enough under concurrent requests.

## Read path

Appointment search is server-paginated. Filters are applied in the database before pagination. The API returns a stable page envelope with `items`, `total`, `page`, and `pageSize`.

## Frontend state

Feature state is held close to the feature using Angular Signals. Search requests use RxJS `switchMap` so an older, slower response cannot replace the result for a newer filter selection.

## Decisions and trade-offs

- A modular monolith keeps local development and task investigation approachable while preserving clear domain boundaries.
- PostgreSQL is used for relational integrity and transactional booking writes.
- The API uses offset pagination for clarity in the starter. High-volume deployments should consider cursor pagination for deep pages.
- The included JWT/password flow is a local development baseline, not a replacement for a managed identity provider.

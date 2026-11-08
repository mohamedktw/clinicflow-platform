# Domain rules

## Appointment lifecycle

- `CONFIRMED` appointments occupy provider time.
- `CANCELLED` appointments do not occupy provider time.
- `COMPLETED` and `NO_SHOW` are terminal states.
- A customer may cancel their own future appointment before the configured cutoff.
- Staff may cancel on behalf of a customer; the actor and reason must be audited.

## Booking invariants

- The start time must be in the future.
- The provider must be active and offer the requested service.
- The requested duration comes from the service record; clients cannot choose an arbitrary end time.
- A provider cannot have overlapping `PENDING` or `CONFIRMED` appointments.
- A booking request with the same idempotency key and same payload returns the original result.
- Reusing an idempotency key with a different payload is a conflict.

## Time zones

- Persist appointment instants as UTC timestamps.
- Persist the IANA time-zone name used when the customer selected the slot.
- Weekly provider availability is expressed in the provider's local time zone.
- Daylight-saving transitions must be tested: some local times do not exist and some occur twice.

## Pagination

- `page` is one-based.
- `pageSize` is between 1 and 100.
- Filtering must happen before pagination.
- The `total` value represents all matching rows, not only the current page.

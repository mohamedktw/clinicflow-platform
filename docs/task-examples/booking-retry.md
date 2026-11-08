# Example task brief: booking retry after a network timeout

## User report

A customer submits a booking request. The API commits the appointment, but the response is lost because the client times out. The customer retries with the same idempotency key and receives a conflict instead of the original booking result.

## Expected behavior

- Repeating the same request with the same idempotency key returns the original appointment.
- Reusing that key with a different payload returns a clear conflict.
- Concurrent retries must not create duplicate appointments.
- The audit trail must contain one creation event for the booking.

## Verifier ideas

Exercise sequential retries, payload mismatch, and concurrent requests against a real PostgreSQL test database. Assert appointment count, response identity, status codes, and audit event count. Avoid asserting a particular internal implementation.

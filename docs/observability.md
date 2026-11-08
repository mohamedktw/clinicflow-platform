# Observability and debugging

Every API request receives an `x-request-id` (or a generated UUID). The response echoes the id, and structured request logs include it. When investigating a report, start with the request id, then compare the API log, database transaction outcome, and audit events for the affected entity.

Useful signals to add before production:

- API latency by route and status code.
- Booking conflict and idempotency replay counts.
- Database transaction retries and exclusion-constraint violations.
- Availability lookup duration by provider and requested date.
- Frontend failed requests and route-level load time.

Example request/response correlation:

```text
requestId=8a5f... method=POST path=/api/v1/appointments status=409 duration=34ms
response: { "error": { "code": "BOOKING_CONFLICT" }, "requestId": "8a5f..." }
```

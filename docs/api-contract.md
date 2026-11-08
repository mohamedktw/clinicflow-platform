# API contract (starter)

Base path: `/api/v1`

## Authentication

`POST /auth/session`

```json
{ "email": "staff@clinicflow.local", "password": "..." }
```

Returns `{ "accessToken": "...", "user": { "id": "...", "role": "STAFF" } }`.

## Appointments

- `GET /appointments?page=1&pageSize=20&status=CONFIRMED`
- `POST /appointments` (CUSTOMER or STAFF)
- `POST /appointments/:id/cancel` (owner or STAFF)

Create body:

```json
{
  "providerId": "provider-id",
  "serviceId": "service-id",
  "startsAt": "2026-12-01T15:00:00.000Z",
  "timezone": "America/Toronto",
  "idempotencyKey": "client-generated-unique-key"
}
```

Cancel body: `{ "reason": "Schedule changed", "expectedVersion": 1 }`.

## Availability

- `GET /providers/:providerId/slots?date=2026-12-01&timezone=America/Toronto`

All error responses use `{ error: { code, message }, requestId }`.

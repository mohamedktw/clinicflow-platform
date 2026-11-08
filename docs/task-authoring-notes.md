# Engineering task opportunities

The codebase contains several cross-cutting areas that can support realistic investigation tasks. These are examples for maintainers; they are not pre-written assessment answers.

- Concurrent booking requests and database-level overlap protection.
- Retry behavior when a client times out after a booking commit.
- Daylight-saving gaps and repeated local times in provider schedules.
- Cancellation cutoff rules and optimistic concurrency.
- Search filters combined with stable pagination.
- Frontend stale-response handling when filters change quickly.
- Audit completeness when a transaction fails partway through.
- Role checks across customer and staff endpoints.

A strong task should describe the user-visible problem and expected behavior, not prescribe the implementation. The verifier should test observable behavior and important edge cases rather than match a particular code shape.

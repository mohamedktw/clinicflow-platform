# Example task brief: provider availability across daylight-saving changes

## User report

A provider's recurring schedule is entered in local time. Around a daylight-saving transition, the available slots shown to customers do not match the provider's expected local working hours.

## Expected behavior

- Slots are based on the provider's IANA time zone, not the browser's local zone.
- Nonexistent local wall-clock times are not offered.
- A slot crossing a time-zone offset transition is handled consistently.
- Persisted appointment instants remain unambiguous UTC values.

## Verifier ideas

Test dates immediately before, during, and after the spring-forward and fall-back transitions. Include a customer whose browser time zone differs from the provider's time zone.

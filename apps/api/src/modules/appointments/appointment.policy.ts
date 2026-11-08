import { AppError } from '../../common/errors/app-error.js';

export function assertWithinProviderWindow(
  requestedStartMinute: number,
  requestedEndMinute: number,
  windowStartMinute: number,
  windowEndMinute: number,
): void {
  if (requestedStartMinute < windowStartMinute || requestedEndMinute > windowEndMinute || requestedEndMinute <= requestedStartMinute) {
    throw new AppError(400, 'The selected time is outside provider availability', 'OUTSIDE_AVAILABILITY');
  }
}

export function intervalsOverlap(startA: Date, endA: Date, startB: Date, endB: Date): boolean {
  // Half-open intervals allow one appointment to start exactly when another ends.
  return startA < endB && endA > startB;
}

export function assertCancellationAllowed(startsAt: Date, now = new Date(), cutoffHours = 24): void {
  const cutoffMs = cutoffHours * 60 * 60 * 1000;
  if (startsAt.getTime() - now.getTime() < cutoffMs) {
    throw new AppError(400, `Appointments must be cancelled at least ${cutoffHours} hours in advance`, 'CANCELLATION_CUTOFF');
  }
}

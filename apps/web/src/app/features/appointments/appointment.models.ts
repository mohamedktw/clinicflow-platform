export type AppointmentStatus = 'CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'NO_SHOW';
export interface Appointment {
  id: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  status: AppointmentStatus;
  version: number;
  service: { name: string; durationMin: number };
  customer: { displayName: string; email: string };
}
export interface PageResult<T> { items: T[]; total: number; page: number; pageSize: number; totalPages: number; }

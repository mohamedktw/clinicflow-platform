import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { AuthStore, SessionUser } from '../../core/auth/auth.store';
import { Appointment } from './appointment.models';
import { AppointmentApiService } from './appointment-api.service';
import { Subject, switchMap, of, catchError } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AppointmentStore } from './appointment.store';

interface Provider { id: string; timezone: string; user: { displayName: string }; services: { priceCents: number; service: { id: string; name: string; durationMin: number } }[]; }
interface Slot { startsAt: string; endsAt: string; timezone: string; }

@Component({
  selector: 'cf-booking-page',
  standalone: true,
  imports: [DatePipe, FormsModule],
  providers: [AppointmentStore],
  templateUrl: './booking-page.component.html',
  styleUrl: './booking-page.component.css',
})
export class BookingPageComponent implements OnInit {
  readonly store = inject(AppointmentStore);
  readonly auth = inject(AuthStore);
  private readonly http = inject(HttpClient);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly api = inject(AppointmentApiService);
  private readonly slotChanges = new Subject<void>();
  providers: Provider[] = [];
  providerId = '';
  serviceId = '';
  date = '';
  slots: Slot[] = [];
  selectedSlot = '';
  slotsLoading = false;
  showBooking = false;
  busy = false;
  status = '';
  message = '';
  actionError = '';
  cancelling: Appointment | null = null;
  reason = '';
  private bookingKey = crypto.randomUUID();
  get provider(): Provider | undefined { return this.providers.find(p => p.id === this.providerId); }
  constructor() {
    this.slotChanges.pipe(switchMap(() => {
      if (!this.provider || !this.date) return of({ data: [] as Slot[] });
      return this.http.get<{ data: Slot[] }>(`/api/v1/providers/${this.providerId}/slots`, {
        params: { date: this.date, timezone: this.provider.timezone },
      }).pipe(catchError(() => { this.actionError = 'Could not load available times. Please try again.'; return of({ data: [] as Slot[] }); }));
    }), takeUntilDestroyed()).subscribe(result => {
      const duration = this.provider?.services.find(s => s.service.id === this.serviceId)?.service.durationMin ?? 30;
      this.slots = result.data.filter(slot => new Date(slot.startsAt).getTime() > Date.now() &&
        Array.from({ length: Math.ceil(duration / 30) }, (_, i) => result.data.some(other =>
          new Date(other.startsAt).getTime() === new Date(slot.startsAt).getTime() + i * 30 * 60000)).every(Boolean));
      this.slotsLoading = false;
      this.changeDetector.markForCheck();
    });
  }
  slotOffset(instant: string): string {
    const parts = new Intl.DateTimeFormat('en', { timeZone: this.provider?.timezone, timeZoneName: 'longOffset' }).formatToParts(new Date(instant));
    return parts.find(p => p.type === 'timeZoneName')?.value.replace('GMT', '') || '+0000';
  }
  loadProviders(): void {
    this.http.get<{ data: Provider[] }>('/api/v1/providers').subscribe({
      next: result => { this.providers = result.data; this.providerId = result.data[0]?.id ?? ''; this.changeProvider(); this.changeDetector.markForCheck(); },
      error: () => { this.actionError = 'Could not load providers. Refresh to try again.'; this.changeDetector.markForCheck(); },
    });
  }
  changeProvider(): void { this.serviceId = this.provider?.services[0]?.service.id ?? ''; this.loadSlots(); }
  loadSlots(): void { this.selectedSlot = ''; this.slots = []; this.actionError = ''; this.slotsLoading = true; this.bookingKey = crypto.randomUUID(); this.slotChanges.next(); }
  selectSlot(startsAt: string): void {
    if (this.selectedSlot !== startsAt) this.bookingKey = crypto.randomUUID();
    this.selectedSlot = startsAt;
  }
  refresh(): void { this.store.load({ page: 1, pageSize: 10, status: this.status || undefined }); }
  book(): void {
    if (this.busy || !this.selectedSlot || !this.provider) return;
    this.busy = true; this.actionError = ''; this.message = '';
    this.http.post('/api/v1/appointments', { providerId: this.providerId, serviceId: this.serviceId,
      startsAt: this.selectedSlot, timezone: this.provider.timezone, idempotencyKey: this.bookingKey }).subscribe({
      next: () => { this.busy = false; this.message = 'Appointment booked successfully.'; this.refresh(); this.loadSlots(); this.changeDetector.markForCheck(); },
      error: (error: HttpErrorResponse) => { this.busy = false; this.actionError = error.error?.error?.message ?? 'Could not book appointment. Please try again.'; this.changeDetector.markForCheck(); },
    });
  }
  canCancel(item: Appointment): boolean { return item.status === 'CONFIRMED' && new Date(item.startsAt).getTime() - Date.now() >= 86400000; }
  cancel(): void {
    if (!this.cancelling || this.busy || this.reason.trim().length < 3) return;
    this.busy = true; this.actionError = ''; this.message = '';
    this.api.cancel(this.cancelling.id, this.reason.trim(), this.cancelling.version).subscribe({
      next: () => { this.busy = false; this.cancelling = null; this.reason = ''; this.message = 'Appointment cancelled.'; this.refresh(); this.loadSlots(); this.changeDetector.markForCheck(); },
      error: (error: HttpErrorResponse) => { this.busy = false; this.actionError = error.error?.error?.message ?? 'Could not cancel appointment.'; this.changeDetector.markForCheck(); },
    });
  }
  email = '';
  password = '';
  signingIn = false;
  loginError: string | null = null;
  ngOnInit(): void {
    if (this.auth.isAuthenticated()) { this.refresh(); this.loadProviders(); }
  }
  signIn(): void {
    if (this.signingIn) return;
    this.signingIn = true;
    this.loginError = null;
    this.http.post<{ accessToken: string; user: SessionUser }>('/api/v1/auth/session', {
      email: this.email, password: this.password,
    }).subscribe({
      next: (session) => {
        this.auth.setSession(session.accessToken, session.user);
        this.password = '';
        this.signingIn = false;
        this.refresh(); this.loadProviders();
      },
      error: (error: HttpErrorResponse) => {
        this.signingIn = false;
        this.loginError = error.status === 401 ? 'Email or password is incorrect.' : 'Could not sign in. Please try again.';
        this.changeDetector.markForCheck();
      },
    });
  }
  signOut(): void { this.auth.clear(); this.showBooking = false; this.cancelling = null; this.message = ''; this.actionError = ''; }
  previous(): void { this.store.load({ page: Math.max(1, this.store.page().page - 1), pageSize: 10, status: this.status || undefined }); }
  next(): void { if (this.store.hasNextPage()) this.store.load({ page: this.store.page().page + 1, pageSize: 10, status: this.status || undefined }); }
}

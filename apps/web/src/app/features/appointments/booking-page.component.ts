import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { AuthStore, SessionUser } from '../../core/auth/auth.store';
import { AppointmentStore } from './appointment.store';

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
  email = '';
  password = '';
  signingIn = false;
  loginError: string | null = null;
  ngOnInit(): void {
    if (this.auth.isAuthenticated()) this.store.load({ page: 1, pageSize: 10 });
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
        this.store.load({ page: 1, pageSize: 10 });
      },
      error: (error: HttpErrorResponse) => {
        this.signingIn = false;
        this.loginError = error.status === 401 ? 'Email or password is incorrect.' : 'Could not sign in. Please try again.';
      },
    });
  }
  signOut(): void { this.auth.clear(); }
  previous(): void { this.store.setPage(Math.max(1, this.store.page().page - 1)); }
  next(): void { if (this.store.hasNextPage()) this.store.setPage(this.store.page().page + 1); }
}

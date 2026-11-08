import { Injectable, computed, signal } from '@angular/core';

export interface SessionUser { id: string; email: string; displayName: string; role: 'CUSTOMER' | 'PROVIDER' | 'STAFF'; }

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly tokenState = signal<string | null>(sessionStorage.getItem('clinicflow-token'));
  private readonly userState = signal<SessionUser | null>(null);
  readonly token = this.tokenState.asReadonly();
  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => this.tokenState() !== null);

  setSession(token: string, user: SessionUser): void {
    sessionStorage.setItem('clinicflow-token', token);
    this.tokenState.set(token);
    this.userState.set(user);
  }
  clear(): void {
    sessionStorage.removeItem('clinicflow-token');
    this.tokenState.set(null);
    this.userState.set(null);
  }
}

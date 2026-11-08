import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Appointment, PageResult } from './appointment.models';

@Injectable({ providedIn: 'root' })
export class AppointmentApiService {
  private readonly http = inject(HttpClient);
  list(filters: { page: number; pageSize: number; status?: string }): Observable<{ data: PageResult<Appointment> }> {
    let params = new HttpParams().set('page', filters.page).set('pageSize', filters.pageSize);
    if (filters.status) params = params.set('status', filters.status);
    return this.http.get<{ data: PageResult<Appointment> }>('/api/v1/appointments', { params });
  }
  cancel(id: string, reason: string, expectedVersion: number): Observable<{ data: Appointment }> {
    return this.http.post<{ data: Appointment }>(`/api/v1/appointments/${id}/cancel`, { reason, expectedVersion });
  }
}

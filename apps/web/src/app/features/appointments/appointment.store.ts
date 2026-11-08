import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { AppointmentApiService } from './appointment-api.service';
import { Appointment, PageResult } from './appointment.models';

type Query = { page: number; pageSize: number; status?: string };
const emptyPage: PageResult<Appointment> = { items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };

@Injectable()
export class AppointmentStore {
  private readonly api = inject(AppointmentApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly queryChanges = new Subject<Query>();
  private readonly pageState = signal(emptyPage);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  readonly page = this.pageState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly hasNextPage = computed(() => this.pageState().page < this.pageState().totalPages);

  constructor() {
    this.queryChanges.pipe(
      debounceTime(120),
      distinctUntilChanged((a, b) => a.page === b.page && a.pageSize === b.pageSize && a.status === b.status),
      tap(() => { this.loadingState.set(true); this.errorState.set(null); }),
      switchMap((query) => this.api.list(query).pipe(
        tap((response) => this.pageState.set(response.data)),
        catchError(() => { this.errorState.set('Could not load appointments. Please try again.'); return of(null); }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.loadingState.set(false));
  }

  load(query: Query): void { this.queryChanges.next(query); }
  setPage(page: number): void { this.load({ ...this.pageState(), page }); }
}

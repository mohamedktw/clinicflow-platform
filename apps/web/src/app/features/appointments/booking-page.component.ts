import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AppointmentStore } from './appointment.store';

@Component({
  selector: 'cf-booking-page',
  standalone: true,
  imports: [DatePipe],
  providers: [AppointmentStore],
  templateUrl: './booking-page.component.html',
  styleUrl: './booking-page.component.css',
})
export class BookingPageComponent implements OnInit {
  readonly store = inject(AppointmentStore);
  ngOnInit(): void { this.store.load({ page: 1, pageSize: 10 }); }
  previous(): void { this.store.setPage(Math.max(1, this.store.page().page - 1)); }
  next(): void { if (this.store.hasNextPage()) this.store.setPage(this.store.page().page + 1); }
}

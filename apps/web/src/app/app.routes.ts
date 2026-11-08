import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/appointments/booking-page.component').then((m) => m.BookingPageComponent) },
  { path: '**', redirectTo: '' },
];

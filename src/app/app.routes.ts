import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./features/dashboard').then((m) => m.Dashboard), title: 'Work queues' },
  { path: 'queues/:code', loadComponent: () => import('./features/queue').then((m) => m.QueuePage), title: 'Queue' },
  { path: 'cases/new', loadComponent: () => import('./features/new-case').then((m) => m.NewCase), title: 'New stop-listing' },
  { path: 'cases/:appId', loadComponent: () => import('./features/case-detail').then((m) => m.CaseDetailPage), title: 'Case' },
  { path: 'search', loadComponent: () => import('./features/search').then((m) => m.SearchPage), title: 'Search' },
  { path: 'reports', loadComponent: () => import('./features/reports').then((m) => m.ReportsPage), title: 'Reports' },
  { path: 'admin', loadComponent: () => import('./features/admin').then((m) => m.AdminPage), title: 'Administration' },
  { path: '**', redirectTo: '' },
];

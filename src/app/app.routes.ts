import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'cases/new', loadComponent: () => import('./layout/plain-layout').then((m) => m.PlainLayout),
    children: [{ path: '', loadComponent: () => import('./features/new-case').then((m) => m.NewCase), title: 'Submit Stop-listing' }],
  },
  {
    path: 'reversal', loadComponent: () => import('./layout/plain-layout').then((m) => m.PlainLayout),
    children: [{ path: '', loadComponent: () => import('./features/reversal').then((m) => m.ReversalPage), title: 'Submit Reversal' }],
  },
  {
    path: '', loadComponent: () => import('./layout/home-layout').then((m) => m.HomeLayout),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./layout/landing').then((m) => m.Landing), title: 'Home' },
      { path: 'queues/:code', loadComponent: () => import('./features/queue').then((m) => m.QueuePage), title: 'Applications' },
      { path: 'cases/:appId/id-details', loadComponent: () => import('./features/id-details').then((m) => m.IdDetailsPage), title: 'ID Details' },
      { path: 'cases/:appId', loadComponent: () => import('./features/case-detail').then((m) => m.CaseDetailPage), title: 'Application Details' },
      { path: 'search', loadComponent: () => import('./features/search').then((m) => m.SearchPage), title: 'Search' },
      { path: 'reports', loadComponent: () => import('./features/reports').then((m) => m.ReportsPage), title: 'Reports' },
      { path: 'admin', loadComponent: () => import('./features/admin').then((m) => m.AdminPage), title: 'Administration' },
    ],
  },
  { path: '**', redirectTo: '' },
];

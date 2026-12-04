import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService } from './core/api.service';
import { AuthService } from './core/auth.service';
import { Me } from './core/models';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a class="skip" href="#main">Skip to content</a>
    <header class="top">
      <strong class="brand">NIRA Cancellation Services</strong>
      <nav aria-label="Main">
        <a routerLink="/" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">Work queues</a>
        @if (can('STOPLIST_SUBMITTER', 'LEGAL_OFFICER')) { <a routerLink="/cases/new" routerLinkActive="on">New stop-listing</a> }
        <a routerLink="/search" routerLinkActive="on">Search</a>
        @if (can('LEGAL_SUPERVISOR', 'EXECUTIVE_DIRECTOR', 'SYSTEM_ADMIN', 'AUDITOR')) { <a routerLink="/reports" routerLinkActive="on">Reports</a> }
        @if (can('SYSTEM_ADMIN')) { <a routerLink="/admin" routerLinkActive="on">Administration</a> }
      </nav>
      <span class="who">{{ me()?.name }} <button type="button" class="link" (click)="logout()">Sign out</button></span>
    </header>
    <main id="main"><router-outlet /></main>
  `,
})
export class App {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  protected readonly me = signal<Me | null>(null);
  constructor() { this.api.me().subscribe({ next: (m) => this.me.set(m), error: () => this.me.set(null) }); }
  protected can(...roles: string[]): boolean { return roles.some((r) => this.me()?.roles.includes(r)); }
  protected logout(): void { this.auth.logout(); }
}

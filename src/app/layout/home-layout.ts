import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { QUEUE_UI } from '../core/ui-config';
import { SessionService } from '../core/session.service';
import { Icon } from './icon';

/** Header + left navigation + content, as on the Home / queue mockups. */
@Component({
  selector: 'app-home-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  template: `
    <a class="skip" href="#main">Skip to content</a>
    <header class="hdr">
      <div class="brandbar"><img src="img/nira-logo.png" alt="NIRA" class="logo" /><span class="ptitle">NIRA Cancellation Services Portal</span></div>
      <div class="hdr-actions">
        @if (s.can('LEGAL_OFFICER')) { <a class="btn outline" routerLink="/reversal"><app-icon name="undo" /> Submit Reversal</a> }
        @if (s.can('STOPLIST_SUBMITTER', 'LEGAL_OFFICER')) {
          <a class="btn primary" routerLink="/cases/new"><app-icon name="plus" /> Submit Stop-listing</a>
        }
      </div>
    </header>
    <div class="body">
      <aside class="side" aria-label="Main">
        <nav>
          @for (q of s.nav(); track q.code) {
            <a [routerLink]="['/queues', q.code]" routerLinkActive="on">
              <app-icon [name]="ui(q.code).icon" /><span>{{ ui(q.code).label }}</span>
              @if (q.count > 0) { <span class="pill" [attr.aria-label]="q.count + ' cases'">{{ q.count }}</span> }
            </a>
          }
          <a routerLink="/search" routerLinkActive="on"><app-icon name="list" /><span>Search</span></a>
          @if (s.can('LEGAL_SUPERVISOR', 'EXECUTIVE_DIRECTOR', 'SYSTEM_ADMIN', 'AUDITOR')) { <a routerLink="/reports" routerLinkActive="on"><app-icon name="all" /><span>Reports</span></a> }
          @if (s.can('SYSTEM_ADMIN')) { <a routerLink="/admin" routerLinkActive="on"><app-icon name="all" /><span>Administration</span></a> }
        </nav>
        <div class="usercard">
          <div class="who"><span class="avatar"><app-icon name="user" [size]="18" /></span>
            <span class="uname"><strong>{{ s.profile().name || s.me()?.name }}</strong><small>{{ s.profile().email }}</small></span></div>
          <button type="button" class="btn outline" (click)="s.logout()"><app-icon name="logout" /> Logout</button>
        </div>
      </aside>
      <main id="main"><router-outlet /></main>
    </div>
  `,
})
export class HomeLayout {
  protected readonly s = inject(SessionService);
  protected ui(code: string) { return QUEUE_UI[code]; }
}

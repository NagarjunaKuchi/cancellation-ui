import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { embedDashboard } from '@superset-ui/embedded-sdk';
import { ApiService, problemText } from '../core/api.service';
import { ConfigService } from '../core/config.service';

/**
 * Embeds an Apache Superset dashboard. The backend issues a short-lived guest token whose row-level-security
 * clauses are built server-side; this page never holds Superset credentials.
 */
@Component({
  template: `
    <h1>Reports</h1>
    @if (!enabled) { <p>Reports are not configured for this environment.</p> }
    @else {
      <label for="dash">Dashboard</label>
      <select id="dash" (change)="open($any($event.target).value)">
        <option value="">Select…</option>
        @for (d of dashboards; track d.id) { <option [value]="d.id">{{ d.label }}</option> }
      </select>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <div #host class="embed" aria-label="Dashboard"></div>
    }
  `,
})
export class ReportsPage {
  private readonly api = inject(ApiService);
  private readonly cfg = inject(ConfigService).value.reports;
  protected readonly enabled = !!this.cfg?.enabled;
  protected readonly dashboards = this.cfg?.dashboards ?? [];
  protected readonly error = signal('');
  private readonly host = viewChild<ElementRef<HTMLElement>>('host');

  protected open(id: string): void {
    const el = this.host()?.nativeElement;
    if (!id || !el || !this.cfg) return;
    el.innerHTML = '';
    embedDashboard({
      id, supersetDomain: this.cfg.supersetDomain, mountPoint: el,
      fetchGuestToken: () => new Promise<string>((resolve, reject) =>
        this.api.guestToken(id).subscribe({ next: (r) => resolve(r.token), error: (e) => { this.error.set(problemText(e)); reject(e); } })),
      dashboardUiConfig: { hideTitle: true, filters: { expanded: false } },
    }).catch((e) => this.error.set(String(e?.message ?? 'The dashboard could not be loaded.')));
  }
}

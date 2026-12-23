import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { debounceTime } from 'rxjs';
import { SessionService } from '../core/session.service';
import { ApiService, problemText } from '../core/api.service';
import { CaseListItem, Page } from '../core/models';
import { QUEUE_UI } from '../core/ui-config';
import { Icon } from '../layout/icon';

/** One work queue as a list: Request ID, reason, NIN/AIN, date, status. Search and Filters are applied by the server, so they cover the whole queue. */
@Component({
  imports: [DatePipe, ReactiveFormsModule, Icon],
  template: `
    <h1>{{ ui().title }}</h1>
    @if (flash()) { <p class="ok" role="status">{{ flash() }}</p> }
    <div class="toolbar">
      <input type="search" class="grow" placeholder="Search by Request ID or NIN/ AIN" aria-label="Search this list by request ID or NIN/ AIN" [formControl]="text" />
      <button type="button" class="btn outline" (click)="showFilters.set(!showFilters())" [attr.aria-expanded]="showFilters()">Filters@if (activeFilters()) { ({{ activeFilters() }}) }</button>
      <button type="button" class="btn outline" (click)="go(page())"><app-icon name="refresh" /> Refresh</button>
    </div>
    @if (showFilters()) {
      <div class="filters">
        <label>Reason <select [formControl]="reasonF"><option value="">All</option>@for (r of reasonOptions(); track r.code) { <option [value]="r.code">{{ r.label }}</option> }</select></label>
        <label>Status <select [formControl]="statusF"><option value="">All</option>@for (st of statusOptions(); track st) { <option [value]="st">{{ statusLabel(st) }}</option> }</select></label>
        <button type="button" class="btn outline" (click)="clearFilters()">Clear</button>
      </div>
    }
    @if (error()) { <p class="error" role="alert">{{ error() }} <button type="button" class="link" (click)="go(page())">Retry</button></p> }
    @if (data(); as d) {
      <table class="grid">
        <caption class="sr">{{ ui().title }}</caption>
        <thead><tr><th scope="col" class="nw">Cancellation Request ID</th><th scope="col">{{ ui().reasonHeading ?? 'Reason for Stop-listing' }}</th><th scope="col">NIN/ AIN</th><th scope="col">Date</th><th scope="col">Status</th></tr></thead>
        <tbody>
          @for (c of d.items; track c.applicationId) {
            <tr tabindex="0" (click)="open(c)" (keydown.enter)="open(c)">
              <td class="nw"><a [href]="'/cases/' + c.applicationId" (click)="$event.preventDefault()">{{ c.applicationId }}</a></td>
              <td>{{ ui().reasonHeading ? reversalLabel(c.reversalReasonCode) : reasonLabel(c.reasonCode) }}</td><td class="nw">{{ c.idValueMasked }}</td>
              <td class="nw">{{ c.createdAt | date: 'dd-MMM-yyyy' }}</td><td>{{ statusLabel(c.status) }}</td>
            </tr>
          } @empty { <tr><td colspan="5" class="empty">{{ filtered() ? 'No applications match your search.' : 'No applications in this list.' }}</td></tr> }
        </tbody>
      </table>
      <p class="pager" aria-live="polite">
        <span>{{ d.total ? 'Showing ' + (d.page * d.size + 1) + '–' + (d.page * d.size + d.items.length) + ' of ' + d.total + ' records' : '0 records' }}</span>
        @if (d.total > d.size) {
          <button type="button" class="btn outline" (click)="go(d.page - 1)" [disabled]="d.page === 0">Previous</button>
          Page {{ d.page + 1 }} of {{ pages(d) }}
          <button type="button" class="btn outline" (click)="go(d.page + 1)" [disabled]="d.page + 1 >= pages(d)">Next</button>
        }
      </p>
    } @else if (!error()) { <p aria-live="polite">Loading…</p> }
  `,
})
export class QueuePage {
  readonly code = input.required<string>();
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  protected readonly data = signal<Page<CaseListItem> | null>(null);
  protected readonly page = signal(0);
  protected readonly error = signal('');
  protected readonly showFilters = signal(false);
  protected readonly text = new FormControl('', { nonNullable: true });
  protected readonly reasonF = new FormControl('', { nonNullable: true });
  protected readonly statusF = new FormControl('', { nonNullable: true });
  private readonly reasons = signal<Record<string, string>>({});
  private readonly reversalReasons = signal<Record<string, string>>({});
  private readonly statuses = signal<Record<string, string>>({});
  protected readonly statusOptions = signal<string[]>([]);
  protected readonly reasonOptions = computed(() => Object.entries(this.reasons()).map(([code, label]) => ({ code, label })));
  protected readonly ui = computed(() => QUEUE_UI[this.code()] ?? { label: this.code(), title: this.code(), icon: 'list' as const });
  protected readonly activeFilters = signal(0);
  protected readonly filtered = signal(false);
  /** A confirmation handed over by the case page (read once, then cleared). */
  protected readonly flash = signal('');

  constructor() {
    this.flash.set(this.session.flash()); this.session.flash.set('');
    // typing waits for a short pause; selecting a filter applies at once; every change goes back to page 1
    this.text.valueChanges.pipe(debounceTime(300)).subscribe(() => this.go(0));
    this.reasonF.valueChanges.subscribe(() => this.go(0));
    this.statusF.valueChanges.subscribe(() => this.go(0));
    this.api.refData('STOPLIST_REASON').subscribe((r) => this.reasons.set(Object.fromEntries(r.map((x) => [x.code, String(x.meta['shortLabel'] ?? x.label)]))));
    this.api.refData('REVERSAL_REASON').subscribe((r) => this.reversalReasons.set(Object.fromEntries(r.map((x) => [x.code, x.label]))));
    this.api.workflow().subscribe((w) => this.statuses.set(Object.fromEntries(w.statuses.map((x) => [x.code, x.label]))));
    effect(() => {
      const c = this.code();
      this.text.setValue('', { emitEvent: false }); this.reasonF.setValue('', { emitEvent: false }); this.statusF.setValue('', { emitEvent: false });
      this.data.set(null); this.statusOptions.set([]);
      this.api.queueStatuses(c).subscribe({ next: (x) => this.statusOptions.set(x), error: () => undefined });
      this.go(0);
    });
  }
  protected reasonLabel(c: string): string { return this.reasons()[c] ?? c; }
  protected reversalLabel(c: string | null | undefined): string { return c ? (this.reversalReasons()[c] ?? c) : ''; }
  protected statusLabel(c: string): string { return this.statuses()[c] ?? c; }
  protected clearFilters(): void { this.reasonF.setValue('', { emitEvent: false }); this.statusF.setValue('', { emitEvent: false }); this.go(0); }
  protected pages(d: Page<CaseListItem>): number { return Math.max(1, Math.ceil(d.total / d.size)); }
  protected open(c: CaseListItem): void { void this.router.navigate(['/cases', c.applicationId]); }
  protected go(page: number): void {
    this.page.set(page);
    const f = { q: this.text.value, reason: this.reasonF.value, status: this.statusF.value };
    this.activeFilters.set((f.reason ? 1 : 0) + (f.status ? 1 : 0));
    this.filtered.set(!!(f.q.trim() || f.reason || f.status));
    this.api.queueCases(this.code(), page, f).subscribe({
      next: (d) => { this.data.set(d); this.error.set(''); this.session.refreshQueues(); },
      error: (e) => this.error.set(problemText(e)),
    });
  }
}

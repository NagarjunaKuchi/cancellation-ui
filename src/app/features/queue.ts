import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { CaseListItem, Page } from '../core/models';
import { QUEUE_UI } from '../core/ui-config';
import { Icon } from '../layout/icon';

/** One work queue as a list: Request ID, reason, NIN/AIN, date, status. Search and Filters narrow the page on screen. */
@Component({
  imports: [DatePipe, ReactiveFormsModule, Icon],
  template: `
    <h1>{{ ui().title }}</h1>
    <div class="toolbar">
      <input type="search" class="grow" placeholder="Search" aria-label="Search this list" [formControl]="text" />
      <button type="button" class="btn outline" (click)="showFilters.set(!showFilters())" [attr.aria-expanded]="showFilters()">Filters@if (activeFilters()) { ({{ activeFilters() }}) }</button>
      <button type="button" class="btn outline" (click)="go(page())"><app-icon name="refresh" /> Refresh</button>
    </div>
    @if (showFilters()) {
      <div class="filters">
        <label>Reason <select [formControl]="reasonF"><option value="">All</option>@for (r of reasonOptions(); track r) { <option [value]="r">{{ reasonLabel(r) }}</option> }</select></label>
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
          @for (c of rows(); track c.applicationId) {
            <tr tabindex="0" (click)="open(c)" (keydown.enter)="open(c)">
              <td class="nw"><a [href]="'/cases/' + c.applicationId" (click)="$event.preventDefault()">{{ c.applicationId }}</a></td>
              <td>{{ reasonLabel(c.reasonCode) }}</td><td class="nw">{{ c.idValueMasked }}</td>
              <td class="nw">{{ c.createdAt | date: 'dd-MMM-yyyy' }}</td><td>{{ statusLabel(c.status) }}</td>
            </tr>
          } @empty { <tr><td colspan="5" class="empty">{{ d.items.length ? 'No applications match your search.' : 'No applications in this list.' }}</td></tr> }
        </tbody>
      </table>
      @if (d.total > d.size) {
        <p class="pager"><button type="button" class="btn outline" (click)="go(d.page - 1)" [disabled]="d.page === 0">Previous</button>
          Page {{ d.page + 1 }} of {{ pages(d) }} ({{ d.total }})
          <button type="button" class="btn outline" (click)="go(d.page + 1)" [disabled]="d.page + 1 >= pages(d)">Next</button></p>
      }
    } @else if (!error()) { <p aria-live="polite">Loading…</p> }
  `,
})
export class QueuePage {
  readonly code = input.required<string>();
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly data = signal<Page<CaseListItem> | null>(null);
  protected readonly page = signal(0);
  protected readonly error = signal('');
  protected readonly showFilters = signal(false);
  protected readonly text = new FormControl('', { nonNullable: true });
  protected readonly reasonF = new FormControl('', { nonNullable: true });
  protected readonly statusF = new FormControl('', { nonNullable: true });
  private readonly textV = signal(''); private readonly reasonV = signal(''); private readonly statusV = signal('');
  private readonly reasons = signal<Record<string, string>>({});
  private readonly statuses = signal<Record<string, string>>({});
  protected readonly ui = computed(() => QUEUE_UI[this.code()] ?? { label: this.code(), title: this.code(), icon: 'list' as const });

  protected readonly reasonOptions = computed(() => [...new Set((this.data()?.items ?? []).map((c) => c.reasonCode))]);
  protected readonly statusOptions = computed(() => [...new Set((this.data()?.items ?? []).map((c) => c.status))]);
  protected readonly activeFilters = computed(() => (this.reasonV() ? 1 : 0) + (this.statusV() ? 1 : 0));
  protected readonly rows = computed(() => {
    const t = this.textV().trim().toLowerCase();
    return (this.data()?.items ?? []).filter((c) =>
      (!this.reasonV() || c.reasonCode === this.reasonV()) && (!this.statusV() || c.status === this.statusV())
      && (!t || [c.applicationId, c.idValueMasked, this.reasonLabel(c.reasonCode), this.statusLabel(c.status)].some((v) => v.toLowerCase().includes(t))));
  });

  constructor() {
    this.text.valueChanges.subscribe((v) => this.textV.set(v));
    this.reasonF.valueChanges.subscribe((v) => this.reasonV.set(v));
    this.statusF.valueChanges.subscribe((v) => this.statusV.set(v));
    this.api.refData('STOPLIST_REASON').subscribe((r) => this.reasons.set(Object.fromEntries(r.map((x) => [x.code, String(x.meta['shortLabel'] ?? x.label)]))));
    this.api.workflow().subscribe((w) => this.statuses.set(Object.fromEntries(w.statuses.map((x) => [x.code, x.label]))));
    effect(() => { this.code(); this.text.setValue(''); this.clearFilters(); this.data.set(null); this.go(0); });
  }
  protected reasonLabel(c: string): string { return this.reasons()[c] ?? c; }
  protected statusLabel(c: string): string { return this.statuses()[c] ?? c; }
  protected clearFilters(): void { this.reasonF.setValue(''); this.statusF.setValue(''); }
  protected pages(d: Page<CaseListItem>): number { return Math.max(1, Math.ceil(d.total / d.size)); }
  protected open(c: CaseListItem): void { void this.router.navigate(['/cases', c.applicationId]); }
  protected go(page: number): void {
    this.page.set(page);
    this.api.queueCases(this.code(), page).subscribe({ next: (d) => { this.data.set(d); this.error.set(''); }, error: (e) => this.error.set(problemText(e)) });
  }
}

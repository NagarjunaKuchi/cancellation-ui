import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { CaseListItem, Page } from '../core/models';

@Component({
  imports: [RouterLink, DatePipe],
  template: `
    <h1>Queue: {{ code() }}</h1>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (data(); as d) {
      <table>
        <caption class="sr">Cases in this queue</caption>
        <thead><tr><th scope="col">Application</th><th scope="col">ID</th><th scope="col">Status</th><th scope="col">Assigned to</th><th scope="col">Created</th><th scope="col">Due</th></tr></thead>
        <tbody>
          @for (c of d.items; track c.applicationId) {
            <tr>
              <th scope="row"><a [routerLink]="['/cases', c.applicationId]">{{ c.applicationId }}</a></th>
              <td>{{ c.idType }} {{ c.idValueMasked }}</td><td>{{ c.status }}</td><td>{{ c.assignedToName ?? '—' }}</td>
              <td>{{ c.createdAt | date: 'dd MMM yyyy' }}</td><td>{{ c.stageDueAt ? (c.stageDueAt | date: 'dd MMM yyyy') : '—' }}</td>
            </tr>
          } @empty { <tr><td colspan="6">No cases.</td></tr> }
        </tbody>
      </table>
      <p class="pager">
        <button type="button" (click)="go(d.page - 1)" [disabled]="d.page === 0">Previous</button>
        Page {{ d.page + 1 }} of {{ pages(d) }} ({{ d.total }} cases)
        <button type="button" (click)="go(d.page + 1)" [disabled]="d.page + 1 >= pages(d)">Next</button>
      </p>
    } @else if (!error()) { <p aria-live="polite">Loading…</p> }
  `,
})
export class QueuePage {
  readonly code = input.required<string>();
  private readonly api = inject(ApiService);
  protected readonly data = signal<Page<CaseListItem> | null>(null);
  protected readonly error = signal('');
  constructor() { effect(() => this.go(0)); }
  protected pages(d: Page<CaseListItem>): number { return Math.max(1, Math.ceil(d.total / d.size)); }
  protected go(page: number): void {
    this.api.queueCases(this.code(), page).subscribe({ next: (d) => { this.data.set(d); this.error.set(''); }, error: (e) => this.error.set(problemText(e)) });
  }
}

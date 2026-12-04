import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { QueueSummary } from '../core/models';

@Component({
  imports: [RouterLink],
  template: `
    <h1>Work queues</h1>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @else if (queues() === null) { <p aria-live="polite">Loading…</p> }
    @else if (queues()!.length === 0) { <p>No queues are available for your role.</p> }
    <ul class="tiles">
      @for (q of queues(); track q.code) {
        <li><a [routerLink]="['/queues', q.code]"><span class="count">{{ q.count }}</span><span>{{ q.label }}</span></a></li>
      }
    </ul>
  `,
})
export class Dashboard {
  protected readonly queues = signal<QueueSummary[] | null>(null);
  protected readonly error = signal('');
  constructor() { inject(ApiService).queues().subscribe({ next: (q) => this.queues.set(q), error: (e) => this.error.set(problemText(e)) }); }
}

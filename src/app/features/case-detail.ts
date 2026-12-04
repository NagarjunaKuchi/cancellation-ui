import { DatePipe, JsonPipe, KeyValuePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { Availability, CaseDetail } from '../core/models';
import { ActionForm, ActionSubmit } from './action-form';

@Component({
  imports: [DatePipe, KeyValuePipe, ActionForm, RouterLink],
  template: `
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (message()) { <p class="ok" role="status">{{ message() }}</p> }
    @if (d(); as c) {
      <h1>{{ c.header.applicationId }} <span class="badge">{{ c.statusLabel }}</span></h1>
      <dl class="facts">
        <dt>{{ c.header.idType }}</dt><dd>{{ c.header.idValue }}</dd>
        <dt>Reason</dt><dd>{{ c.header.reasonCode }}@if (c.header.reasonComment) { — {{ c.header.reasonComment }} }</dd>
        <dt>Requesting entity</dt><dd>{{ c.header.requestingEntity }}@if (c.header.requestingEntityOther) { ({{ c.header.requestingEntityOther }}) }</dd>
        <dt>Submitted by</dt><dd>{{ c.header.reporterName }} on {{ c.header.createdAt | date: 'dd MMM yyyy HH:mm' }}</dd>
        <dt>Assigned to</dt><dd>{{ c.header.assignedToName ?? 'Unassigned' }}</dd>
        @if (c.header.stageDueAt) { <dt>Next deadline</dt><dd>{{ c.header.stageDueAt | date: 'dd MMM yyyy' }}</dd> }
      </dl>

      <section aria-labelledby="act">
        <h2 id="act">Actions</h2>
        @if (selected(); as a) {
          <app-action-form [action]="a" (submitted)="run(c.header.version, a, $event)" (cancelled)="selected.set(null)" />
        } @else {
          <div class="row">
            @for (a of c.actions; track a.code) {
              <button type="button" [disabled]="!a.enabled" [attr.title]="a.reason" (click)="selected.set(a)">{{ a.label }}</button>
              @if (!a.enabled) { <span class="sr">{{ a.reason }}</span> }
            } @empty { <p>No actions are available to you for this case.</p> }
          </div>
        }
      </section>

      <section aria-labelledby="st">
        <h2 id="st">Stages</h2>
        <table><thead><tr><th scope="col">#</th><th scope="col">Stage</th><th scope="col">State</th><th scope="col">Owner</th><th scope="col">Opened</th><th scope="col">Due</th><th scope="col">Outcome</th><th scope="col">Details</th></tr></thead>
          <tbody>@for (s of c.stages; track s.seq) {
            <tr><td>{{ s.seq }}</td><td>{{ s.stageCode }}</td><td>{{ s.state }}</td><td>{{ s.assignedToName ?? '—' }}</td>
              <td>{{ s.openedAt | date: 'dd MMM yyyy' }}</td><td>{{ s.dueAt ? (s.dueAt | date: 'dd MMM yyyy') : '—' }}@if (s.extendedCount) { (extended) }</td>
              <td>{{ s.outcome ?? '—' }}</td>
              <td>@for (kv of s.data | keyvalue; track kv.key) { <div>{{ kv.key }}: {{ kv.value }}</div> }</td></tr>
          } @empty { <tr><td colspan="8">No stages yet.</td></tr> }</tbody></table>
      </section>

      <section aria-labelledby="dc">
        <h2 id="dc">Documents</h2>
        <ul>@for (x of c.documents; track x.id) { <li><button type="button" class="link" (click)="download(x.id, x.fileName)">{{ x.fileName }}</button> — {{ x.docType }}</li> } @empty { <li>No documents.</li> }</ul>
      </section>

      <section aria-labelledby="hs">
        <h2 id="hs">History</h2>
        <ol class="timeline">@for (e of c.events; track e.eventSeq) {
          <li><strong>{{ e.action }}</strong> {{ e.fromStatus ?? '' }} → {{ e.toStatus }} · {{ e.actorName }} · {{ e.at | date: 'dd MMM yyyy HH:mm' }}
            @if (e.comment) { <blockquote>{{ e.comment }}</blockquote> }</li>
        }</ol>
      </section>
      <p><a routerLink="/">Back to work queues</a></p>
    } @else if (!error()) { <p aria-live="polite">Loading…</p> }
  `,
})
export class CaseDetailPage {
  readonly appId = input.required<string>();
  private readonly api = inject(ApiService);
  protected readonly d = signal<CaseDetail | null>(null);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly selected = signal<Availability | null>(null);
  constructor() { effect(() => this.load()); }

  private load(): void {
    this.api.detail(this.appId()).subscribe({ next: (c) => { this.d.set(c); this.error.set(''); }, error: (e) => this.error.set(problemText(e)) });
  }

  protected run(version: number, a: Availability, s: ActionSubmit): void {
    this.api.act(this.appId(), { action: a.code, expectedVersion: version, comment: s.comment, data: s.data, documentIds: s.documentIds }).subscribe({
      next: () => { this.selected.set(null); this.message.set(`${a.label}: done.`); this.load(); },
      error: (e) => { this.error.set(problemText(e)); if (e?.error?.code === 'STALE_VERSION') this.load(); },
    });
  }

  protected download(id: string, name: string): void {
    this.api.downloadDocument(id).subscribe({
      next: (b) => { const url = URL.createObjectURL(b); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); },
      error: (e) => this.error.set(problemText(e)),
    });
  }
}

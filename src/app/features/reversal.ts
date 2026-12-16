import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { ApiService, problemText } from '../core/api.service';
import { Availability, CaseListItem } from '../core/models';
import { SessionService } from '../core/session.service';
import { ActionForm, ActionSubmit } from './action-form';
import { Dialog } from './dialog';

const ELIGIBLE = ['CANCELLED', 'AUTO_CANCELLED'];

/** Submit a Reversal of Cancellation (mockups pages 25-26): find the cancelled record, then submit the reversal. */
@Component({
  imports: [ReactiveFormsModule, DatePipe, ActionForm, Dialog],
  template: `
    <h1 class="pt">Submit a Reversal of Cancellation</h1>
    <p class="muted">Enter the details to submit reversal of cancellation of NIN/ AIN</p>
    <form class="panel" (submit)="$event.preventDefault(); search()">
      <h2>Retrieve Cancellation Record</h2>
      <div class="row3">
        <div class="field"><label for="rid">Cancellation Request ID</label><input id="rid" [formControl]="rid" autocomplete="off" /></div>
        <div class="field"><label for="nin">NIN/ AIN</label><input id="nin" [formControl]="nin" autocomplete="off" /></div>
        <div class="field vbtn"><button type="submit" class="btn primary" [disabled]="busy()">Search</button></div>
      </div>
      <p class="muted">Enter the Cancellation Request ID, the NIN/ AIN, or both.</p>
    </form>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (message()) { <p class="ok" role="status">{{ message() }}</p> }
    @if (rows(); as r) {
      <section class="panel"><h2>Cancellation Record Details</h2>
        <table class="grid plain-rows">
          <thead><tr><th scope="col">Cancellation Request ID</th><th scope="col">Reason for Cancellation</th><th scope="col">Date</th><th scope="col">NIN/ AIN Status</th><th scope="col">More Actions</th><th scope="col">Reversal</th></tr></thead>
          <tbody>@for (c of r; track c.applicationId) {
            <tr><td class="nw">{{ c.applicationId }}</td><td>{{ reasons()[c.reasonCode] ?? c.reasonCode }}</td><td class="nw">{{ c.createdAt | date: 'dd MMM yyyy' }}</td>
              <td>{{ statusText(c.status) }}</td>
              <td><button type="button" class="btn primary sm" (click)="view(c.applicationId)">View Details</button></td>
              <td><button type="button" class="btn primary sm" [disabled]="!eligible(c) || busy()" [attr.title]="eligible(c) ? null : 'Only cancelled records can be reversed'" (click)="start(c)">Submit Reversal</button></td></tr>
          } @empty { <tr><td colspan="6" class="empty">No matching cancellation record that you are allowed to see.</td></tr> }</tbody>
        </table></section>
    }
    @if (action(); as a) {
      <app-dialog [heading]="'Submit Reversal - ' + target()" (closed)="action.set(null)">
        <app-action-form [action]="a" (submitted)="run(a, $event)" (cancelled)="action.set(null)" />
      </app-dialog>
    }
    <div class="footer"><button type="button" class="btn outline" (click)="back()">← Back</button></div>
  `,
})
export class ReversalPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  protected readonly rid = new FormControl('', { nonNullable: true });
  protected readonly nin = new FormControl('', { nonNullable: true });
  protected readonly rows = signal<CaseListItem[] | null>(null);
  protected readonly reasons = signal<Record<string, string>>({});
  private readonly statuses = signal<Record<string, string>>({});
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly busy = signal(false);
  protected readonly action = signal<Availability | null>(null);
  protected readonly target = signal('');
  private version = 0;

  constructor() {
    this.api.refData('STOPLIST_REASON').subscribe((r) => this.reasons.set(Object.fromEntries(r.map((i) => [i.code, i.label]))));
    this.api.workflow().subscribe((w) => this.statuses.set(Object.fromEntries(w.statuses.map((s) => [s.code, s.label]))));
  }

  protected eligible(c: CaseListItem): boolean { return ELIGIBLE.includes(c.status); }
  protected statusText(s: string): string { return ELIGIBLE.includes(s) ? 'DEACTIVATED' : (this.statuses()[s] ?? s); }

  protected search(keepMessage = false): void {
    const id = this.rid.value.trim(), nin = this.nin.value.trim();
    if (!id && !nin) { this.error.set('Enter a Cancellation Request ID or a NIN/ AIN.'); return; }
    this.busy.set(true); this.error.set(''); if (!keepMessage) this.message.set('');
    forkJoin([id ? this.api.search(id) : of(null), nin ? this.api.search(nin) : of(null)]).subscribe({
      next: ([a, b]) => {
        // both given: keep only records that match both
        const list = a && b ? a.filter((x) => b.some((y) => y.applicationId === x.applicationId)) : (a ?? b ?? []);
        this.rows.set(list); this.busy.set(false);
      },
      error: (e) => { this.error.set(problemText(e)); this.busy.set(false); },
    });
  }

  protected start(c: CaseListItem): void {
    this.busy.set(true); this.error.set('');
    this.api.detail(c.applicationId).subscribe({
      next: (d) => {
        this.busy.set(false);
        const a = d.actions.find((x) => x.code === 'REQUEST_REVERSAL');
        if (!a || !a.enabled) { this.error.set(a?.reason ?? 'You cannot request a reversal for this record.'); return; }
        this.version = d.header.version; this.target.set(c.applicationId); this.action.set(a);
      },
      error: (e) => { this.error.set(problemText(e)); this.busy.set(false); },
    });
  }

  protected run(a: Availability, s: ActionSubmit): void {
    this.api.act(this.target(), { action: a.code, expectedVersion: this.version, comment: s.comment, data: s.data, documentIds: s.documentIds }).subscribe({
      next: () => { this.session.refreshQueues(); this.action.set(null); this.message.set(`Reversal submitted for ${this.target()}. It now awaits the Executive Director.`); this.search(true); },
      error: (e) => { this.action.set(null); this.error.set(problemText(e)); },
    });
  }

  protected view(id: string): void { void this.router.navigate(['/cases', id]); }
  protected back(): void { const q = this.session.nav()[0]; void this.router.navigateByUrl(q ? `/queues/${q.code}` : '/'); }
}

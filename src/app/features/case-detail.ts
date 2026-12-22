import { DatePipe, KeyValuePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { Availability, CaseDetail, IdDetails } from '../core/models';
import { ACTION_HINT, ACTION_ORDER } from '../core/ui-config';
import { SessionService } from '../core/session.service';
import { Icon } from '../layout/icon';
import { ActionForm, ActionSubmit } from './action-form';
import { Dialog } from './dialog';
import { OutcomeDialog, OutcomeKind } from './outcome-dialog';

/** Application Details (mockups pages 8-9): summary on the left, details in the centre, History/Documents on the right. */
@Component({
  imports: [DatePipe, KeyValuePipe, ActionForm, Dialog, OutcomeDialog, Icon],
  template: `
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (message()) { <p class="ok" role="status">{{ message() }}</p> }
    @if (d(); as c) {
      <h1 class="pt">Application Details</h1>
      <div class="three">
        <aside class="lpane">
          <dl><dt>Cancellation Request ID</dt><dd>{{ c.header.applicationId }}</dd><dt>Status</dt><dd>{{ c.statusLabel }}</dd></dl>
          <details open><summary>Application Details</summary>
            <dl><dt>Assigned to</dt><dd>{{ c.header.assignedToName ?? 'Unassigned' }}</dd><dt>Submitted by</dt><dd>{{ c.header.reporterName }}</dd>
              <dt>Submitted on</dt><dd>{{ c.header.createdAt | date: 'dd-MMM-yyyy' }}</dd>
              @if (c.header.stageDueAt) { <dt>Next deadline</dt><dd>{{ c.header.stageDueAt | date: 'dd-MMM-yyyy' }}</dd> }</dl></details>
          <details><summary>Stages</summary>
            @for (s of c.stages; track s.seq) { <div class="stg"><strong>{{ s.seq }}. {{ s.stageCode }}</strong> <small>{{ s.state }}</small>
              @for (kv of s.data | keyvalue; track kv.key) { <div class="muted">{{ kv.key }}: {{ kv.value }}</div> }</div> }</details>
        </aside>

        <div class="cpane">
          <section class="panel"><h2>Application Details</h2><div class="kv3">
            <div><small>{{ c.header.idType }}</small>{{ c.header.idValue }}</div>
            <div><small>Date of Birth</small>{{ c.header.dateOfBirth ? (c.header.dateOfBirth | date: 'dd-MMM-yyyy') : '—' }}</div>
            <div><small>Reason for Stop-listing</small>{{ reasonLabel(c.header.reasonCode) }}</div>
            <div><small>Comments</small>{{ c.header.reasonComment ?? '—' }}</div>
            <div><small>Requested Entity</small>{{ entityLabel(c.header.requestingEntity) }}@if (c.header.requestingEntityOther) { ({{ c.header.requestingEntityOther }}) }</div></div>
            <span class="photo" aria-label="Photo not available"><app-icon name="user" [size]="64" /></span></section>
          <h2 class="sh">Personal Details <button type="button" class="btn outline sm" (click)="viewAll(c.header.applicationId)">View all Details</button></h2>
          @if (p(); as x) {
            <section class="panel"><div class="kv3">
              <div><small>Surname</small>{{ x.surname }}</div><div><small>Given Name</small>{{ x.givenName }}</div><div><small>Other Name</small>{{ x.otherName }}</div>
              <div><small>Registration Type</small>{{ x.registrationType }}</div><div><small>Gender</small>{{ x.gender }}</div><div><small>Marital Status</small>{{ x.maritalStatus }}</div>
              <div><small>Nationality</small>{{ x.nationality }}</div></div></section>
          } @else { <p class="muted">{{ pNote() }}</p> }
        </div>

        <aside class="rpane">
          <div class="tabs" role="tablist"><button type="button" role="tab" [class.on]="tab() === 'h'" [attr.aria-selected]="tab() === 'h'" (click)="tab.set('h')">History</button>
            <button type="button" role="tab" [class.on]="tab() === 'd'" [attr.aria-selected]="tab() === 'd'" (click)="tab.set('d')">Documents</button></div>
          @if (tab() === 'h') {
            <ol class="timeline">@for (e of c.events; track e.eventSeq) {
              <li><strong>{{ e.action }}</strong><small>{{ e.at | date: 'dd-MMM-yyyy HH:mm' }} · {{ e.actorName }}</small>
                @if (e.comment) { <blockquote>{{ e.comment }}</blockquote> }</li> }</ol>
          } @else {
            <ul class="files">@for (x of c.documents; track x.id) { <li><span>{{ x.fileName }} <small>{{ x.docType }}</small></span><button type="button" class="secondary" (click)="download(x.id, x.fileName)">View</button></li> } @empty { <li>No documents.</li> }</ul>
          }
        </aside>
      </div>

      <div class="footer">
        <button type="button" class="btn outline" (click)="back()">← Back</button>
        <button type="button" class="btn primary" [disabled]="!choices().length" [attr.title]="choices().length ? null : 'No actions are available to you for this case'" (click)="open.set(true)">Select Action ▾</button>
      </div>

      @if (open()) {
        <app-dialog heading="Select Action" sub="Choose the action you want to perform for this application. Only one action can be selected." (closed)="open.set(false)">
          <div class="cards" role="radiogroup" aria-label="Action">
            @for (a of choices(); track a.code) {
              <label class="card" [class.on]="pick() === a.code"><input type="radio" name="act" [value]="a.code" [checked]="pick() === a.code" (change)="pick.set(a.code)" />
                <span><strong>{{ a.label }}</strong><small>{{ hint(a.code) }}</small></span></label>
            }
          </div>
          <div class="actions"><button type="button" class="btn outline" (click)="open.set(false)">Cancel</button>
            <button type="button" class="btn primary" [disabled]="!pick()" (click)="choose()">Submit</button></div>
        </app-dialog>
      }
      @if (outcome(); as k) {
        <app-dialog [heading]="k === 'NOTICE' ? 'Notice of Intention to Cancel' : 'Flagged for Interview'" (closed)="outcome.set(null)">
          <app-outcome-dialog [kind]="k" [caseId]="c.header.applicationId" [offered]="c.actions" [version]="c.header.version"
            (done)="finished($event)" (failed)="partial($event)" (cancelled)="outcome.set(null)" />
        </app-dialog>
      }
      @if (selected(); as a) {
        <app-dialog [heading]="a.label" (closed)="selected.set(null)">
          <app-action-form [action]="a" (submitted)="run(c.header.version, a, $event)" (cancelled)="selected.set(null)" />
        </app-dialog>
      }
    } @else if (!error()) { <p aria-live="polite">Loading…</p> }
  `,
})
export class CaseDetailPage {
  readonly appId = input.required<string>();
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  protected readonly d = signal<CaseDetail | null>(null);
  protected readonly p = signal<IdDetails | null>(null);
  protected readonly pNote = signal('Loading personal details…');
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly tab = signal<'h' | 'd'>('h');
  protected readonly open = signal(false);
  protected readonly pick = signal('');
  protected readonly selected = signal<Availability | null>(null);
  /** Enabled actions only; the mockup's seven choices first, in its order, then any others the workflow offers. */
  protected readonly choices = computed(() => {
    const all = this.d()?.actions ?? [];
    const has = (c: string) => all.some((a) => a.code === c);
    // The notice and interview pop-ups combine "record the outcome" with the final action, so those pieces are not listed on their own.
    const hide = new Set<string>();
    const extra: Availability[] = [];
    const synth = (code: string, label: string): Availability => ({ code, label, enabled: true, reason: null, fields: [], commentRequired: true, requiredDocuments: [] });
    if (has('RECORD_NOTICE_SERVICE')) { ['RECORD_NOTICE_SERVICE', 'CANCEL_RECORD', 'CLEAR_NOTICE', 'KEEP_PENDING_NOTICE'].forEach((c) => hide.add(c)); extra.push(synth('@NOTICE', 'Notice of Intention to Cancel outcome')); }
    if (has('RECORD_INTERVIEW')) { ['RECORD_INTERVIEW', 'CLEAR_FLAG', 'KEEP_PENDING_INTERVIEW', 'ISSUE_NOTICE'].forEach((c) => hide.add(c)); extra.push(synth('@INTERVIEW', 'Interview outcome')); }
    const on = [...all.filter((a) => a.enabled && !hide.has(a.code)), ...extra];
    const rank = (c: string) => { const i = ACTION_ORDER.indexOf(c); return i < 0 ? 99 : i; };
    return [...on].sort((a, b) => rank(a.code) - rank(b.code));
  });
  private readonly reasons = signal<Record<string, string>>({});
  private readonly entities = signal<Record<string, string>>({});
  constructor() {
    effect(() => { this.load(); this.loadProfile(); });
    this.api.refData('STOPLIST_REASON').subscribe((r) => this.reasons.set(Object.fromEntries(r.map((i) => [i.code, i.label]))));
    this.api.refData('REQUESTING_ENTITY').subscribe((r) => this.entities.set(Object.fromEntries(r.map((i) => [i.code, i.label]))));
  }
  protected reasonLabel(code: string): string { return this.reasons()[code] ?? code; }
  protected entityLabel(code: string): string { return this.entities()[code] ?? code; }

  protected hint(code: string): string {
    if (code === '@NOTICE') return 'Record whether the notice was served, then cancel, clear or keep pending.';
    if (code === '@INTERVIEW') return 'Record the interview outcome, then issue a notice, clear the flag or keep pending.';
    return ACTION_HINT[code] ?? '';
  }

  /** afterAction: the reload that follows the user's own action. If the case has left their reach (moved to someone else), go back to the list. */
  private load(afterAction = false): void {
    this.api.detail(this.appId()).subscribe({
      next: (c) => { this.d.set(c); this.error.set(''); },
      error: (e) => {
        if (afterAction && (e?.status === 403 || e?.status === 404)) {
          this.session.flash.set(`${this.message() || this.error()} ${this.appId()} has moved out of your lists.`.trim());
          this.back();
          return;
        }
        this.error.set(problemText(e));
      },
    });
  }
  private loadProfile(): void {
    this.api.idDetails(this.appId()).subscribe({ next: (x) => this.p.set(x), error: () => this.pNote.set('Personal details are not available from the register.') });
  }

  protected readonly outcome = signal<OutcomeKind | null>(null);
  protected finished(msg: string): void { this.session.refreshQueues(); this.outcome.set(null); this.pick.set(''); this.message.set(msg); this.error.set(''); this.load(true); }
  protected partial(msg: string): void { this.session.refreshQueues(); this.outcome.set(null); this.pick.set(''); this.message.set(''); this.error.set(msg); this.load(true); }

  protected choose(): void {
    if (this.pick() === '@NOTICE' || this.pick() === '@INTERVIEW') { this.outcome.set(this.pick() === '@NOTICE' ? 'NOTICE' : 'INTERVIEW'); this.open.set(false); return; }
    this.selected.set(this.choices().find((a) => a.code === this.pick()) ?? null); this.open.set(false);
  }

  protected run(version: number, a: Availability, s: ActionSubmit): void {
    this.api.act(this.appId(), { action: a.code, expectedVersion: version, comment: s.comment, data: s.data, documentIds: s.documentIds }).subscribe({
      next: () => { this.session.refreshQueues(); this.selected.set(null); this.pick.set(''); this.message.set(`${a.label}: done.`); this.load(true); },
      error: (e) => { this.selected.set(null); this.error.set(problemText(e)); if (e?.error?.code === 'STALE_VERSION') this.load(); },
    });
  }

  protected viewAll(id: string): void { void this.router.navigate(['/cases', id, 'id-details']); }
  protected back(): void { const q = this.session.nav()[0]; void this.router.navigateByUrl(q ? `/queues/${q.code}` : '/'); }

  protected download(id: string, name: string): void {
    this.api.downloadDocument(id).subscribe({
      next: (b) => { const url = URL.createObjectURL(b); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); },
      error: (e) => this.error.set(problemText(e)),
    });
  }
}

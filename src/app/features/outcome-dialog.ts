import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ApiService, problemText } from '../core/api.service';
import { Availability } from '../core/models';

export type OutcomeKind = 'NOTICE' | 'INTERVIEW';

interface Choice { code: string; title: string; hint: string; }
const FINALS: Record<OutcomeKind, Choice[]> = {
  NOTICE: [
    { code: 'CANCEL_RECORD', title: 'Cancel Record', hint: 'Cancel the record and deactivate the NIN/AIN.' },
    { code: 'CLEAR_NOTICE', title: 'Clear Notice', hint: 'Remove the notice and keep the NIN/AIN active.' },
    { code: 'KEEP_PENDING_NOTICE', title: 'Keep Pending', hint: 'Keep the application pending for 60 days.' },
  ],
  INTERVIEW: [
    { code: 'ISSUE_NOTICE', title: 'Issue Notice', hint: 'Issue a notice of intention to cancel.' },
    { code: 'CLEAR_FLAG', title: 'Clear Interview Flag', hint: 'Remove the interview flag and keep the NIN/AIN active.' },
    { code: 'KEEP_PENDING_INTERVIEW', title: 'Keep Pending', hint: 'Keep the application pending.' },
  ],
};

/**
 * The combined pop-ups of the mockups (Notice of Intention to Cancel, Flagged for Interview): record the outcome, then choose the
 * final action. The service has these as two actions, so this sends them one after the other; the second is only sent if the first succeeded.
 */
@Component({
  selector: 'app-outcome-dialog',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="f" (submit)="$event.preventDefault(); submit()" class="stack">
      @if (kind() === 'NOTICE') {
        <h3>Notice Served</h3>
        <div class="field"><label>Has the notice been served to the applicant? <span class="req">*</span></label>
          <div class="row"><label class="inl"><input type="radio" formControlName="flag" value="true" /> Yes, Served</label>
            <label class="inl"><input type="radio" formControlName="flag" value="false" /> No, Not Served</label></div></div>
        @if (f.controls.flag.value === 'false') {
          <h3>Substituted Service Details</h3>
          <div class="row3">
            <div class="field"><label for="o-pub">Newspaper Publication <span class="req">*</span></label><input id="o-pub" formControlName="publicationName" maxlength="200" /></div>
            <div class="field"><label for="o-pd">Date of Publication <span class="req">*</span></label><input id="o-pd" type="date" formControlName="publicationDate" [max]="today" /></div>
            <div class="field"><label for="o-pg">Page Number <span class="req">*</span></label><input id="o-pg" formControlName="pageNumber" maxlength="20" /></div>
          </div>
        }
      } @else {
        <h3>Appeared for Interview</h3>
        <div class="field"><label>Has the individual appeared for the interview? <span class="req">*</span></label>
          <div class="row"><label class="inl"><input type="radio" formControlName="flag" value="true" /> Yes</label>
            <label class="inl"><input type="radio" formControlName="flag" value="false" /> No</label></div></div>
        <h3>Interview Details</h3>
        <div class="field"><label for="o-id">Date of Interview <span class="req">*</span></label><input id="o-id" type="date" formControlName="interviewDate" /></div>
        <div class="field"><label for="o-in">Interview Notes <span class="req">*</span></label><textarea id="o-in" rows="3" formControlName="notes" maxlength="4000"></textarea></div>
      }
      @for (d of required(); track d) {
        <div class="field"><label [for]="'o-d-' + d">Supporting Document: {{ docName(d) }} <span class="req">*</span></label>
          <input [id]="'o-d-' + d" type="file" accept=".pdf,.jpg,.jpeg,.png" (change)="upload($event, d)" />
          @if (uploaded()[d]) { <span class="ok">Uploaded: {{ uploaded()[d] }}</span> }</div>
      }
      <h3>Final Action <span class="req">*</span></h3>
      <div class="cards" role="radiogroup" aria-label="Final action">
        @for (c of finals(); track c.code) {
          <label class="card" [class.on]="f.controls.final.value === c.code"><input type="radio" formControlName="final" [value]="c.code" />
            <span><strong>{{ c.title }}</strong><small>{{ c.hint }}</small></span></label>
        }
      </div>
      <div class="field"><label for="o-c">Comments <span class="req">*</span></label><textarea id="o-c" rows="2" formControlName="comment" maxlength="4000"></textarea></div>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <div class="actions"><button type="button" class="btn outline" (click)="cancelled.emit()">Cancel</button>
        <button type="submit" class="btn primary" [disabled]="busy()">Submit</button></div>
    </form>
  `,
})
export class OutcomeDialog {
  readonly kind = input.required<OutcomeKind>();
  readonly caseId = input.required<string>();
  /** The actions the case offers (including ones not yet enabled), so only valid final choices are shown. */
  readonly offered = input.required<Availability[]>();
  readonly version = input.required<number>();
  readonly done = output<string>();
  readonly failed = output<string>();
  readonly cancelled = output<void>();

  private readonly api = inject(ApiService);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly finals = computed(() => FINALS[this.kind()].filter((c) => this.offered().some((a) => a.code === c.code)));
  protected readonly uploaded = signal<Record<string, string>>({});
  private readonly ids = signal<Record<string, string>>({});
  /** Today as yyyy-MM-dd in local time: the latest allowed publication date. */
  protected readonly today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  /** Documents the first call needs: the interview's, or (notice) those its documentWhen rule asks for the current answer. */
  protected required(): string[] {
    if (this.kind() === 'INTERVIEW') return this.offered().find((a) => a.code === 'RECORD_INTERVIEW')?.requiredDocuments ?? [];
    const rule = this.offered().find((a) => a.code === 'RECORD_NOTICE_SERVICE')?.documentWhen;
    const served = this.f.controls.flag.value === '' ? null : this.f.controls.flag.value === 'true';
    return rule && rule.field === 'served' && served === rule.equals ? rule.categories.map((c) => `${rule.stage}|${c}`) : [];
  }
  protected docName(code: string): string { return (code.split('|')[1] ?? code).replaceAll('_', ' ').toLowerCase(); }
  protected upload(ev: Event, code: string): void {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.api.upload(file, code).subscribe({
      next: (r) => { this.ids.update((m) => ({ ...m, [code]: r.id })); this.uploaded.update((m) => ({ ...m, [code]: r.fileName })); this.error.set(''); },
      error: (e) => this.error.set(problemText(e)),
    });
  }
  protected readonly f = new FormGroup({
    flag: new FormControl('', { nonNullable: true }), publicationName: new FormControl('', { nonNullable: true }),
    publicationDate: new FormControl('', { nonNullable: true }), pageNumber: new FormControl('', { nonNullable: true }),
    interviewDate: new FormControl('', { nonNullable: true }), notes: new FormControl('', { nonNullable: true }),
    final: new FormControl('', { nonNullable: true }), comment: new FormControl('', { nonNullable: true }),
  });

  protected submit(): void {
    const v = this.f.getRawValue();
    const notice = this.kind() === 'NOTICE';
    const missing: string[] = [];
    if (!v.flag) missing.push(notice ? 'whether the notice was served' : 'whether the individual appeared');
    if (notice && v.flag === 'false' && (!v.publicationName.trim() || !v.publicationDate || !v.pageNumber.trim())) missing.push('the substituted service details');
    if (!notice && (!v.interviewDate || !v.notes.trim())) missing.push('the interview date and notes');
    const docs = this.required();
    if (docs.some((d) => !this.ids()[d])) missing.push('the supporting document');
    if (notice && v.flag === 'false' && v.publicationDate > this.today) { this.error.set('The date of publication cannot be in the future.'); return; }
    if (!v.final) missing.push('a final action');
    if (!v.comment.trim()) missing.push('comments');
    if (missing.length) { this.error.set('Please provide ' + missing.join(', ') + '.'); return; }

    const first = notice
      ? { action: 'RECORD_NOTICE_SERVICE', data: { served: v.flag === 'true', ...(v.flag === 'false' ? { publicationName: v.publicationName.trim(), publicationDate: v.publicationDate, pageNumber: v.pageNumber.trim() } : {}) } }
      : { action: 'RECORD_INTERVIEW', data: { appeared: v.flag === 'true', interviewDate: v.interviewDate, notes: v.notes.trim() } };
    this.busy.set(true); this.error.set('');
    // send only the documents the current answer needs (one uploaded before switching to "Served" is left out)
    this.api.act(this.caseId(), { ...first, expectedVersion: this.version(), documentIds: docs.map((d) => this.ids()[d]) }).subscribe({
      next: (r) => this.api.act(this.caseId(), { action: v.final, expectedVersion: r.version, comment: v.comment.trim(), data: {}, documentIds: [] }).subscribe({
        next: () => this.done.emit('Outcome recorded and action completed.'),
        // the outcome is already saved; say so rather than let the person submit it twice
        error: (e) => this.failed.emit(`The outcome was recorded, but the final action was not completed: ${problemText(e)}`),
      }),
      error: (e) => { this.error.set(problemText(e)); this.busy.set(false); },
    });
  }
}

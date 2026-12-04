import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { RefItem } from '../core/models';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <h1>New stop-listing</h1>
    <form [formGroup]="f" (submit)="$event.preventDefault(); submit()" class="stack">
      <div class="field"><label for="idType">Identifier type *</label>
        <select id="idType" formControlName="idType"><option value="NIN">NIN</option><option value="AIN">AIN</option></select></div>
      <div class="field"><label for="idValue">NIN / AIN *</label><input id="idValue" formControlName="idValue" autocomplete="off" maxlength="50" /></div>
      <div class="field"><label for="dob">Date of birth</label><input id="dob" type="date" formControlName="dateOfBirth" /></div>
      <div class="field"><label for="reason">Reason for stop-listing *</label>
        <select id="reason" formControlName="reasonCode"><option value="">Select…</option>@for (r of reasons(); track r.code) { <option [value]="r.code">{{ r.label }}</option> }</select></div>
      @if (f.controls.reasonCode.value === 'OTHER') {
        <div class="field"><label for="rc">Please explain *</label><textarea id="rc" formControlName="reasonComment" rows="3" maxlength="2000"></textarea></div>
      }
      <div class="field"><label for="ent">Requesting entity *</label>
        <select id="ent" formControlName="requestingEntity"><option value="">Select…</option>@for (r of entities(); track r.code) { <option [value]="r.code">{{ r.label }}</option> }</select></div>
      @if (f.controls.requestingEntity.value === 'OTHER') {
        <div class="field"><label for="reo">Entity name *</label><input id="reo" formControlName="requestingEntityOther" maxlength="200" /></div>
      }
      <fieldset><legend>Contact (optional)</legend>
        <div class="field"><label for="em">E-mail</label><input id="em" type="email" formControlName="contactEmail" /></div>
        <div class="field"><label for="cc">Country code</label><input id="cc" formControlName="contactCountryCode" maxlength="10" /></div>
        <div class="field"><label for="ph">Phone</label><input id="ph" formControlName="contactPhone" maxlength="30" /></div>
      </fieldset>
      <fieldset><legend>Supporting documents</legend>
        @for (d of docs(); track d.code) {
          <div class="field"><label [for]="'d-' + d.code">{{ d.label }}@if (d.meta['mandatory']) { * }</label>
            <input [id]="'d-' + d.code" type="file" accept=".pdf,.jpg,.jpeg,.png" (change)="pick($event, d.code)" />
            @if (uploaded()[d.code]) { <span class="ok">Uploaded: {{ uploaded()[d.code].name }}</span> }</div>
        }
      </fieldset>
      <div class="field"><label><input type="checkbox" formControlName="termsAccepted" /> {{ terms() }} *</label></div>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <button type="submit" [disabled]="busy()">Submit stop-listing</button>
    </form>
  `,
})
export class NewCase {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly key = crypto.randomUUID();   // one key per form instance: a double click cannot create two cases
  protected readonly reasons = signal<RefItem[]>([]);
  protected readonly entities = signal<RefItem[]>([]);
  protected readonly docs = signal<RefItem[]>([]);
  protected readonly terms = signal('I accept the terms and conditions');
  protected readonly uploaded = signal<Record<string, { id: string; name: string }>>({});
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly f = new FormGroup({
    idType: new FormControl('NIN', { nonNullable: true }), idValue: new FormControl('', { nonNullable: true }),
    dateOfBirth: new FormControl('', { nonNullable: true }), reasonCode: new FormControl('', { nonNullable: true }),
    reasonComment: new FormControl('', { nonNullable: true }), requestingEntity: new FormControl('', { nonNullable: true }),
    requestingEntityOther: new FormControl('', { nonNullable: true }), contactEmail: new FormControl('', { nonNullable: true }),
    contactCountryCode: new FormControl('', { nonNullable: true }), contactPhone: new FormControl('', { nonNullable: true }),
    termsAccepted: new FormControl(false, { nonNullable: true }),
  });
  constructor() {
    this.api.refData('STOPLIST_REASON').subscribe((r) => this.reasons.set(r));
    this.api.refData('REQUESTING_ENTITY').subscribe((r) => this.entities.set(r));
    this.api.refData('DOC_REQUIREMENT').subscribe((r) => this.docs.set(r.filter((x) => x.meta['stage'] === 'SUBMISSION')));
    this.api.refData('SETTING').subscribe((r) => { const t = r.find((x) => x.code === 'TNC_TEXT'); if (t) this.terms.set(t.label); });
  }
  protected pick(ev: Event, code: string): void {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.api.upload(file, code).subscribe({
      next: (r) => { this.uploaded.update((u) => ({ ...u, [code]: { id: r.id, name: r.fileName } })); this.error.set(''); },
      error: (e) => this.error.set(problemText(e)),
    });
  }
  protected submit(): void {
    const v = this.f.getRawValue();
    const body: Record<string, unknown> = { ...v, documentIds: Object.values(this.uploaded()).map((u) => u.id) };
    for (const k of Object.keys(body)) if (body[k] === '') body[k] = null;
    this.busy.set(true);
    this.api.createCase(body, this.key).subscribe({
      next: (r) => void this.router.navigate(['/cases', r.applicationId]),
      error: (e) => { this.error.set(problemText(e)); this.busy.set(false); },
    });
  }
}

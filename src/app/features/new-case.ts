import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { IdValidation, RefItem } from '../core/models';
import { SessionService } from '../core/session.service';
import { Icon } from '../layout/icon';

interface Doc { id: string; name: string; category: string; categoryLabel: string; }

/** Submit Stop-listing (mockup page 3): validate the NIN/AIN first, then the rest of the form opens. */
@Component({
  imports: [ReactiveFormsModule, Icon],
  template: `
    <h1 class="pt">Submit Stop-listing</h1>
    <form [formGroup]="f" (submit)="$event.preventDefault(); submit()" class="sl">
      <section class="panel"><h2>Data Subject Details</h2>
        <div class="row3">
          <div class="field"><label for="idValue">NIN/ AIN <span class="req">*</span></label>
            <input id="idValue" formControlName="idValue" autocomplete="off" maxlength="50" placeholder="Enter NIN/ AIN" (input)="invalidate()" [attr.aria-invalid]="idState() !== '' && idState() !== 'VALID'" aria-describedby="idmsg" /></div>
          <div class="field"><label for="dob">Date of Birth</label><input id="dob" type="date" formControlName="dateOfBirth" (input)="invalidate()" /></div>
          <div class="field vbtn"><button type="button" class="btn outline" (click)="validate()" [disabled]="!f.controls.idValue.value.trim() || checking()">Validate</button></div>
        </div>
        <p id="idmsg" role="status">
          @switch (idState()) {
            @case ('VALID') { <span class="ok">✓ {{ idMessage() }} ({{ idType() }})</span> }
            @case ('NOT_FOUND') { <span class="error">{{ idMessage() }}</span> }
            @case ('DECEASED') { <span class="error">{{ idMessage() }}</span> }
            @case ('ALREADY_OPEN') { <span class="error">{{ idMessage() }}</span> }
            @default { <span class="muted">Validate the NIN/ AIN to continue.</span> }
          }
        </p>
      </section>

      <fieldset class="locked" [disabled]="idState() !== 'VALID'">
        <section class="panel"><h2>Stop-listing Details</h2>
          <div class="row2">
            <div class="field"><label for="reason">Reason for Stop-listing <span class="req">*</span></label>
              <select id="reason" formControlName="reasonCode"><option value="">Select Reason</option>@for (r of reasons(); track r.code) { <option [value]="r.code">{{ r.label }}</option> }</select></div>
            <div class="field"><label for="ent">Requested Entity <span class="req">*</span></label>
              <select id="ent" formControlName="requestingEntity"><option value="">Select Requested Entity</option>@for (r of entities(); track r.code) { <option [value]="r.code">{{ r.label }}</option> }</select></div>
          </div>
          @if (f.controls.requestingEntity.value === 'OTHER') {
            <div class="field"><label for="reo">Other entity name <span class="req">*</span></label><input id="reo" formControlName="requestingEntityOther" maxlength="200" /></div>
          }
          <div class="field"><label for="rc">Comments @if (commentRequired()) { <span class="req">*</span> }</label>
            <textarea id="rc" formControlName="reasonComment" rows="3" maxlength="4000" placeholder="Enter comments"></textarea></div>
        </section>

        <section class="panel"><h2>Contact Information</h2>
          <div class="row3">
            <div class="field"><label for="em">Email</label><input id="em" type="email" formControlName="contactEmail" maxlength="254" placeholder="Enter email" /></div>
            <div class="field"><label for="cc">Country Code</label>
              <select id="cc" formControlName="contactCountryCode"><option value="">Select</option>@for (c of countries(); track c.code) { <option [value]="c.code">{{ c.label }}</option> }</select></div>
            <div class="field"><label for="ph">Phone Number</label><input id="ph" formControlName="contactPhone" maxlength="30" placeholder="Enter phone number" /></div>
          </div>
        </section>

        <section class="panel"><h2>Supporting Documents <span class="req">*</span></h2>
          <div class="row2">
            <div class="field"><label for="cat">Document type</label>
              <select id="cat" [value]="category()" (change)="category.set($any($event.target).value)">@for (d of docTypes(); track d.code) { <option [value]="d.code">{{ d.label }}@if (d.meta['mandatory']) { (required) }</option> }</select></div>
          </div>
          <label class="drop" for="file" (dragover)="$event.preventDefault()" (drop)="$event.preventDefault(); pick($any($event).dataTransfer?.files)">
            <app-icon name="up" [size]="22" /><span><strong>Upload Supporting Documents</strong><small>Drag and drop or click to browse (PDF, JPG, PNG)</small></span>
            <input id="file" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" (change)="pick($any($event.target).files); $any($event.target).value = ''" />
          </label>
          @if (missing().length) { <p class="muted">Still required: {{ missing().join(', ') }}</p> }
          <h3>Uploaded Documents ({{ uploaded().length }})</h3>
          @if (uploaded().length) {
            <ul class="files">@for (u of uploaded(); track u.id) { <li><span>{{ u.name }} <small>{{ u.categoryLabel }}</small></span><button type="button" class="secondary" (click)="remove(u.id)">Remove</button></li> }</ul>
          }
        </section>

        <section class="panel"><label class="decl"><input type="checkbox" formControlName="termsAccepted" />
          <span>{{ declaration }} <span class="req">*</span></span></label></section>
      </fieldset>

      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <div class="actions">
        <button type="button" class="btn outline" (click)="cancel()">Cancel Application</button>
        <button type="submit" class="btn primary" [disabled]="!ready() || busy()"><app-icon name="plus" /> Submit Stop-listing</button>
      </div>
    </form>

    @if (done()) {
      <div class="scrim"><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dt">
        <h2 id="dt">Stop-listing Submitted</h2>
        <p>Your request was submitted. The Application ID is:</p>
        <p class="appid"><strong>{{ done() }}</strong> <button type="button" class="secondary" (click)="copy()">{{ copied() ? 'Copied' : 'Copy ID' }}</button></p>
        <div class="actions"><button type="button" class="btn outline" (click)="again()">Submit another</button><button type="button" class="btn primary" (click)="finish()">Done</button></div>
      </div></div>
    }
  `,
})
export class NewCase {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  protected readonly declaration = 'I confirm that the information provided is accurate to the best of my knowledge and that the supporting documentation submitted is relevant to the matter referred for review and appropriate action by NIRA';
  private key = crypto.randomUUID();   // one key per submission: a double click cannot create two cases

  protected readonly reasons = signal<RefItem[]>([]);
  protected readonly entities = signal<RefItem[]>([]);
  protected readonly countries = signal<RefItem[]>([]);
  protected readonly docTypes = signal<RefItem[]>([]);
  protected readonly category = signal('');
  protected readonly uploaded = signal<Doc[]>([]);
  protected readonly idState = signal<'' | IdValidation['status']>('');
  protected readonly idType = signal('');
  protected readonly idMessage = signal('');
  protected readonly checking = signal(false);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly done = signal('');
  protected readonly copied = signal(false);
  private readonly values = signal({ reasonCode: '', requestingEntity: '', requestingEntityOther: '', reasonComment: '', termsAccepted: false });

  protected readonly f = new FormGroup({
    idValue: new FormControl('', { nonNullable: true }), dateOfBirth: new FormControl('', { nonNullable: true }),
    reasonCode: new FormControl('', { nonNullable: true }), reasonComment: new FormControl('', { nonNullable: true }),
    requestingEntity: new FormControl('', { nonNullable: true }), requestingEntityOther: new FormControl('', { nonNullable: true }),
    contactEmail: new FormControl('', { nonNullable: true }), contactCountryCode: new FormControl('', { nonNullable: true }),
    contactPhone: new FormControl('', { nonNullable: true }), termsAccepted: new FormControl(false, { nonNullable: true }),
  });

  protected readonly commentRequired = computed(() => this.values().reasonCode === 'OTHER');
  protected readonly missing = computed(() => this.docTypes().filter((d) => d.meta['mandatory'] && !this.uploaded().some((u) => u.category === d.code)).map((d) => d.label));
  protected readonly ready = computed(() => {
    const v = this.values();
    return this.idState() === 'VALID' && !!v.reasonCode && !!v.requestingEntity && v.termsAccepted
      && (v.requestingEntity !== 'OTHER' || !!v.requestingEntityOther.trim())
      && (!this.commentRequired() || !!v.reasonComment.trim()) && this.missing().length === 0;
  });

  constructor() {
    this.f.valueChanges.subscribe(() => this.values.set(this.f.getRawValue()));
    this.api.refData('STOPLIST_REASON').subscribe((r) => this.reasons.set(r));
    this.api.refData('REQUESTING_ENTITY').subscribe((r) => this.entities.set(r));
    this.api.refData('COUNTRY_CODE').subscribe((r) => this.countries.set(r));
    this.api.refData('DOC_REQUIREMENT').subscribe((r) => {
      const d = r.filter((x) => x.meta['stage'] === 'SUBMISSION');
      this.docTypes.set(d); if (d.length) this.category.set(d[0].code);
    });
  }

  /** A new identifier or date means the earlier check no longer applies. */
  protected invalidate(): void { this.idState.set(''); this.idMessage.set(''); }

  protected validate(): void {
    this.checking.set(true); this.error.set('');
    const { idValue, dateOfBirth } = this.f.getRawValue();
    this.api.validateId(idValue.trim(), dateOfBirth || null).subscribe({
      next: (r) => { this.idState.set(r.status); this.idType.set(r.idType ?? ''); this.idMessage.set(r.message); this.checking.set(false); },
      error: (e) => { this.error.set(problemText(e)); this.checking.set(false); },
    });
  }

  protected pick(files: FileList | null | undefined): void {
    if (!files) return;
    const cat = this.docTypes().find((d) => d.code === this.category());
    if (!cat) return;
    for (const file of Array.from(files)) {
      this.api.upload(file, cat.code).subscribe({
        next: (r) => { this.uploaded.update((u) => [...u, { id: r.id, name: r.fileName, category: cat.code, categoryLabel: cat.label }]); this.error.set(''); },
        error: (e) => this.error.set(`${file.name}: ${problemText(e)}`),
      });
    }
  }
  /** Drops the file from this application only; the stored upload is not referenced by any case and is not linked. */
  protected remove(id: string): void { this.uploaded.update((u) => u.filter((x) => x.id !== id)); }

  protected submit(): void {
    if (!this.ready()) return;
    const v = this.f.getRawValue();
    const body: Record<string, unknown> = { ...v, idType: this.idType(), documentIds: this.uploaded().map((u) => u.id) };
    for (const k of Object.keys(body)) if (body[k] === '') body[k] = null;
    this.busy.set(true); this.error.set('');
    this.api.createCase(body, this.key).subscribe({
      next: (r) => { this.done.set(r.applicationId); this.busy.set(false); this.session.refreshQueues(); },
      error: (e) => { this.error.set(problemText(e)); this.busy.set(false); },
    });
  }

  protected copy(): void { void navigator.clipboard?.writeText(this.done()).then(() => this.copied.set(true)); }
  protected again(): void {
    this.done.set(''); this.copied.set(false); this.key = crypto.randomUUID();
    this.f.reset(); this.uploaded.set([]); this.invalidate(); this.error.set('');
  }
  protected finish(): void { void this.router.navigateByUrl(this.firstQueue()); }
  protected cancel(): void { void this.router.navigateByUrl(this.firstQueue()); }
  private firstQueue(): string { const q = this.session.nav()[0]; return q ? `/queues/${q.code}` : '/'; }
}

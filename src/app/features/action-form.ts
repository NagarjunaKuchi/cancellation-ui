import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ApiService, problemText } from '../core/api.service';
import { Availability, Field, RefItem } from '../core/models';

export interface ActionSubmit { comment?: string; data: Record<string, unknown>; documentIds: string[]; }

/** Renders the fields of any workflow action from its definition. No action-specific code. */
@Component({
  selector: 'app-action-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (submit)="$event.preventDefault(); submit()" class="stack">
      <h3>{{ action().label }}</h3>
      @for (f of inputs(); track f.name) {
        <div class="field">
          <label [for]="'f-' + f.name">{{ f.label }}@if (f.required || f.name === 'comment') { <span aria-hidden="true"> *</span> }</label>
          @switch (f.type) {
            @case ('longtext') { <textarea [id]="'f-' + f.name" [formControlName]="f.name" rows="4" maxlength="4000"></textarea> }
            @case ('date') { <input [id]="'f-' + f.name" type="date" [formControlName]="f.name" [attr.max]="f.dateLimit === 'NOT_FUTURE' ? today : null" [attr.min]="f.dateLimit === 'NOT_PAST' ? today : null" /> }
            @case ('number') { <input [id]="'f-' + f.name" type="number" [formControlName]="f.name" /> }
            @case ('boolean') {
              <select [id]="'f-' + f.name" [formControlName]="f.name">
                <option value="">Select…</option><option value="true">Yes</option><option value="false">No</option>
              </select>
            }
            @case ('ref') {
              <select [id]="'f-' + f.name" [formControlName]="f.name">
                <option value="">Select…</option>
                @for (o of options()[f.refType!] ?? []; track o.code) { <option [value]="o.code">{{ o.label }}</option> }
              </select>
            }
            @default { <input [id]="'f-' + f.name" [formControlName]="f.name" [attr.maxlength]="f.maxLength ?? 200" /> }
          }
        </div>
      }
      @if (action().requiredDocuments.length) {
        <fieldset>
          <legend>Required documents</legend>
          @for (d of action().requiredDocuments; track d) {
            <div class="field">
              <label [for]="'d-' + d">{{ docLabel(d) }} *</label>
              <input [id]="'d-' + d" type="file" accept=".pdf,.jpg,.jpeg,.png" (change)="pick($event, d)" />
              @if (uploaded()[d]) { <span class="ok">Uploaded: {{ uploaded()[d].name }}</span> }
            </div>
          }
        </fieldset>
      }
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <div class="row">
        <button type="submit" [disabled]="busy()">Confirm</button>
        <button type="button" class="secondary" (click)="cancelled.emit()">Cancel</button>
      </div>
    </form>
  `,
})
export class ActionForm {
  readonly action = input.required<Availability>();
  readonly submitted = output<ActionSubmit>();
  readonly cancelled = output<void>();
  readonly busyExternal = input(false);

  private readonly api = inject(ApiService);
  protected readonly options = signal<Record<string, RefItem[]>>({});
  protected readonly uploaded = signal<Record<string, { id: string; name: string }>>({});
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  /** Today as yyyy-MM-dd in local time, for dateLimit. */
  protected readonly today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  private labels: Record<string, string> = {};
  protected form = new FormGroup<Record<string, FormControl<string>>>({});
  protected readonly inputs = computed(() => this.action().fields);

  ngOnInit(): void {
    const g: Record<string, FormControl<string>> = {};
    for (const f of this.action().fields) g[f.name] = new FormControl('', { nonNullable: true });
    this.form = new FormGroup(g);
    for (const t of new Set(this.action().fields.filter((f) => f.type === 'ref').map((f) => f.refType!))) {
      this.api.refData(t).subscribe((r) => this.options.update((o) => ({ ...o, [t]: r })));
    }
    if (this.action().requiredDocuments.length) this.api.refData('DOC_REQUIREMENT').subscribe((r) => r.forEach((i) => (this.labels[i.code] = i.label)));
  }

  protected docLabel(code: string): string { return this.labels[code] ?? code.split('|')[1]?.replaceAll('_', ' ') ?? code; }

  protected pick(ev: Event, code: string): void {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.busy.set(true);
    this.api.upload(file, code).subscribe({
      next: (r) => { this.uploaded.update((u) => ({ ...u, [code]: { id: r.id, name: r.fileName } })); this.busy.set(false); this.error.set(''); },
      error: (e) => { this.error.set(problemText(e)); this.busy.set(false); },
    });
  }

  protected submit(): void {
    const data: Record<string, unknown> = {};
    let comment: string | undefined;
    // every confirmation dialog in the mockups marks Comments as required, whatever the workflow says
    const c = this.form.controls['comment'];
    if (c && !c.value.trim()) { this.error.set('Comments are required.'); return; }
    for (const f of this.action().fields) {
      const raw = this.form.controls[f.name].value.trim();
      if (f.name === 'comment') { comment = raw || undefined; continue; }
      if (raw === '') continue;
      data[f.name] = this.convert(f, raw);
    }
    this.error.set('');
    this.submitted.emit({ comment, data, documentIds: Object.values(this.uploaded()).map((u) => u.id) });
  }

  private convert(f: Field, raw: string): unknown {
    if (f.type === 'boolean') return raw === 'true';
    if (f.type === 'number') return Number(raw);
    return raw;
  }
}

import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ApiService, problemText } from '../core/api.service';
import { RefItem, VersionInfo } from '../core/models';

@Component({
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <h1>Administration</h1>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (message()) { <p class="ok" role="status">{{ message() }}</p> }

    <section aria-labelledby="wf"><h2 id="wf">Workflow versions</h2>
      <p>Published versions never change. Running cases keep the version they started on; new cases use the active version.</p>
      <table><thead><tr><th scope="col">Version</th><th scope="col">State</th><th scope="col">Comment</th><th scope="col">Created</th><th scope="col"></th></tr></thead>
        <tbody>@for (v of versions(); track v.version) {
          <tr><th scope="row">{{ v.version }}</th><td>{{ v.state }}</td><td>{{ v.comment }}</td><td>{{ v.createdAt | date: 'dd MMM yyyy HH:mm' }}</td>
            <td>@if (v.state === 'DRAFT') { <button type="button" (click)="publish(v.version)">Publish</button> }
                <button type="button" class="secondary" (click)="copy(v.version)">Copy to draft</button></td></tr>
        }</tbody></table>
      <h3>Edit a definition</h3>
      <label for="def">Definition (JSON)</label>
      <textarea id="def" [formControl]="def" rows="14" spellcheck="false" class="mono"></textarea>
      <label for="cm">Change comment</label><input id="cm" [formControl]="comment" maxlength="400" />
      <div class="row"><button type="button" (click)="validate()">Validate</button><button type="button" (click)="saveDraft()">Save as draft</button></div>
      @for (m of problems(); track m) { <p class="error">{{ m }}</p> }
      @for (m of warnings(); track m) { <p class="warn">{{ m }}</p> }
    </section>

    <section aria-labelledby="rd"><h2 id="rd">Reference data</h2>
      <label for="rt">Type</label><input id="rt" [formControl]="refType" placeholder="e.g. STOPLIST_REASON" />
      <button type="button" (click)="loadRef()">Load</button>
      <table><thead><tr><th scope="col">Code</th><th scope="col">Label</th><th scope="col">Active</th></tr></thead>
        <tbody>@for (r of refs(); track r.code) {
          <tr><th scope="row">{{ r.code }}</th><td><input [value]="r.label" (change)="edit(r, $any($event.target).value, r.active)" [attr.aria-label]="'Label for ' + r.code" /></td>
            <td><input type="checkbox" [checked]="r.active" (change)="edit(r, r.label, $any($event.target).checked)" [attr.aria-label]="'Active ' + r.code" /></td></tr>
        }</tbody></table>
    </section>
  `,
})
export class AdminPage {
  private readonly api = inject(ApiService);
  protected readonly versions = signal<VersionInfo[]>([]);
  protected readonly refs = signal<RefItem[]>([]);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly problems = signal<string[]>([]);
  protected readonly warnings = signal<string[]>([]);
  protected readonly def = new FormControl('', { nonNullable: true });
  protected readonly comment = new FormControl('', { nonNullable: true });
  protected readonly refType = new FormControl('', { nonNullable: true });

  constructor() {
    this.reload();
    this.api.workflow().subscribe((w) => this.def.setValue(JSON.stringify(w, null, 2)));
  }

  private reload(): void { this.api.versions().subscribe({ next: (v) => this.versions.set(v), error: (e) => this.error.set(problemText(e)) }); }
  private parse(): unknown | null {
    try { return JSON.parse(this.def.value); } catch { this.error.set('The definition is not valid JSON.'); return null; }
  }
  private ok(msg: string): void { this.error.set(''); this.message.set(msg); this.reload(); }

  protected validate(): void {
    const d = this.parse(); if (!d) return;
    this.api.validateWorkflow(d).subscribe({ next: (r) => { this.problems.set(r.errors); this.warnings.set(r.warnings); this.error.set(''); this.message.set(r.errors.length ? '' : 'The definition is valid.'); }, error: (e) => this.error.set(problemText(e)) });
  }
  protected saveDraft(): void {
    const d = this.parse(); if (!d) return;
    this.api.saveDraft(d, this.comment.value).subscribe({ next: (r) => { this.warnings.set(r.warnings); this.ok(`Saved as draft version ${r.version}.`); }, error: (e) => this.error.set(problemText(e)) });
  }
  protected publish(v: number): void {
    if (!confirm(`Publish version ${v}? New cases will use it immediately.`)) return;
    this.api.publish(v).subscribe({ next: () => this.ok(`Version ${v} is now active.`), error: (e) => this.error.set(problemText(e)) });
  }
  protected copy(v: number): void { this.api.copyToDraft(v).subscribe({ next: (r) => this.ok(`Copied to draft version ${r.version}.`), error: (e) => this.error.set(problemText(e)) }); }
  protected loadRef(): void { this.api.refData(this.refType.value.trim()).subscribe({ next: (r) => this.refs.set(r), error: (e) => this.error.set(problemText(e)) }); }
  protected edit(r: RefItem, label: string, active: boolean): void {
    this.api.upsertRef(this.refType.value.trim(), r.code, { label, active, sortOrder: r.sortOrder, meta: r.meta }).subscribe({ next: () => { this.ok(`Saved ${r.code}.`); this.loadRef(); }, error: (e) => this.error.set(problemText(e)) });
  }
}

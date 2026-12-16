import { Component, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { CaseDetail, IdDetails } from '../core/models';
import { Icon } from '../layout/icon';

/** Details from the NSIS register for the NIN/AIN on a case (mockup page 10). */
@Component({
  imports: [DatePipe, Icon],
  template: `
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (p(); as x) {
      <h1 class="pt">ID Details - {{ x.idType }} {{ x.idValue }}</h1>
      <div class="three">
        <aside class="lpane"><dl><dt>Cancellation Request ID</dt><dd>{{ appId() }}</dd>@if (c(); as k) { <dt>Status</dt><dd>{{ k.statusLabel }}</dd> }</dl></aside>
        <div class="cpane">
          <h2 class="sh">Personal Details</h2>
          <section class="panel pd"><div class="kv3">
            <div><small>Surname</small>{{ x.surname }}</div><div><small>Given Name</small>{{ x.givenName }}</div><div><small>Other Name</small>{{ x.otherName }}</div>
            <div><small>Registration Type</small>{{ x.registrationType }}</div><div><small>Gender</small>{{ x.gender }}</div><div><small>Marital Status</small>{{ x.maritalStatus }}</div>
            <div><small>Date of Birth</small>{{ x.dateOfBirth | date: 'dd-MMM-yyyy' }}</div><div><small>Nationality</small>{{ x.nationality }}</div><div><small>{{ x.idType }}</small>{{ x.idValue }}</div>
          </div><span class="photo" aria-label="Photo not available"><app-icon name="user" [size]="64" /></span></section>
          <h2 class="sh">Place of Residence</h2>
          <section class="panel"><div class="kv3">
            <div><small>Country</small>{{ x.country }}</div><div><small>District</small>{{ x.district }}</div><div><small>County</small>{{ x.county }}</div>
            <div><small>Sub County</small>{{ x.subCounty }}</div><div><small>Parish</small>{{ x.parish }}</div><div><small>Village</small>{{ x.village }}</div>
            <div><small>Address</small>{{ x.address }}</div></div></section>
        </div>
        <aside class="rpane"><h3>Available Documents</h3>
          <ul class="files">@for (d of x.documents; track d) { <li><span>{{ d }}</span><button type="button" class="secondary" disabled title="Document content is not available from the stub register">View</button></li> }</ul></aside>
      </div>
      <div class="footer"><button type="button" class="btn outline" (click)="back()">← Back</button></div>
    } @else if (!error()) { <p aria-live="polite">Loading…</p> }
  `,
})
export class IdDetailsPage {
  readonly appId = input.required<string>();
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly p = signal<IdDetails | null>(null);
  protected readonly c = signal<CaseDetail | null>(null);
  protected readonly error = signal('');
  constructor() {
    effect(() => {
      const id = this.appId();
      this.api.idDetails(id).subscribe({ next: (r) => this.p.set(r), error: (e) => this.error.set(problemText(e)) });
      this.api.detail(id).subscribe({ next: (r) => this.c.set(r), error: () => undefined });
    });
  }
  protected back(): void { void this.router.navigate(['/cases', this.appId()]); }
}

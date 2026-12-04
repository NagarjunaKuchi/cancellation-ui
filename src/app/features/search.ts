import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, problemText } from '../core/api.service';
import { CaseListItem } from '../core/models';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h1>Search</h1>
    <form (submit)="$event.preventDefault(); run()">
      <label for="q">Application number, NIN or AIN (exact)</label>
      <input id="q" [formControl]="q" autocomplete="off" />
      <button type="submit">Search</button>
    </form>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (results(); as r) {
      <ul>
        @for (c of r; track c.applicationId) { <li><a [routerLink]="['/cases', c.applicationId]">{{ c.applicationId }}</a> — {{ c.idType }} {{ c.idValueMasked }} — {{ c.status }}</li> }
        @empty { <li>No matching case that you are allowed to see.</li> }
      </ul>
    }
  `,
})
export class SearchPage {
  private readonly api = inject(ApiService);
  protected readonly q = new FormControl('', { nonNullable: true });
  protected readonly results = signal<CaseListItem[] | null>(null);
  protected readonly error = signal('');
  protected run(): void {
    if (!this.q.value.trim()) return;
    this.api.search(this.q.value.trim()).subscribe({ next: (r) => { this.results.set(r); this.error.set(''); }, error: (e) => this.error.set(problemText(e)) });
  }
}

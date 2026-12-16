import { Component, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../core/session.service';

/** Opens the first queue the user has, like the mockup's home page (Applications for Review for a Legal Officer). */
@Component({
  template: `@if (s.queues() !== null && s.nav().length === 0) { <p>No work queues are available for your role. Use Search to find an application.</p> } @else { <p aria-live="polite">Loading…</p> }`,
})
export class Landing {
  protected readonly s = inject(SessionService);
  private readonly router = inject(Router);
  constructor() {
    effect(() => { const first = this.s.nav()[0]; if (first) void this.router.navigate(['/queues', first.code], { replaceUrl: true }); });
  }
}

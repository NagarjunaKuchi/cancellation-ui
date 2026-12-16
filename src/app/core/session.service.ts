import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { Me, QueueSummary } from './models';
import { QUEUE_ORDER } from './ui-config';

/** Who is signed in and which work queues they have. Loaded once and shared by every screen. */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  readonly me = signal<Me | null>(null);
  readonly queues = signal<QueueSummary[] | null>(null);
  readonly profile = computed(() => { this.me(); return this.auth.profile(); });

  /** Queues shown in the left navigation: only the ones with a menu entry, in the portal's order. */
  readonly nav = computed(() => {
    const roles = this.me()?.roles ?? [];
    const list = (this.queues() ?? []).filter((q) => QUEUE_ORDER.includes(q.code));
    // an Executive Director who is not also a Legal Officer sees the approval queue, not the tracking list
    const hideTrack = roles.includes('EXECUTIVE_DIRECTOR') && !roles.includes('LEGAL_OFFICER');
    return list.filter((q) => !(hideTrack && q.code === 'REVERSAL_TRACK')).sort((a, b) => QUEUE_ORDER.indexOf(a.code) - QUEUE_ORDER.indexOf(b.code));
  });

  constructor() { this.refresh(); }

  refresh(): void {
    this.api.me().subscribe({ next: (m) => this.me.set(m), error: () => this.me.set(null) });
    this.api.queues().subscribe({ next: (q) => this.queues.set(q), error: () => this.queues.set([]) });
  }
  can(...roles: string[]): boolean { return roles.some((r) => this.me()?.roles.includes(r)); }
  logout(): void { this.auth.logout(); }
}

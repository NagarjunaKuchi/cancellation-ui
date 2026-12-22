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
  /** A one-off confirmation carried to the next list page (an action that moved the case out of the user's reach). */
  readonly flash = signal('');
  readonly profile = computed(() => { this.me(); return this.auth.profile(); });

  /** Queues shown in the left navigation: only the ones with a menu entry, in the portal's order. */
  readonly nav = computed(() => {
    const roles = this.me()?.roles ?? [];
    const list = (this.queues() ?? []).filter((q) => QUEUE_ORDER.includes(q.code));
    // an Executive Director who is not also a Legal Officer sees the approval queue, not the tracking list
    const hideTrack = roles.includes('EXECUTIVE_DIRECTOR') && !roles.includes('LEGAL_OFFICER');
    return list.filter((q) => !(hideTrack && q.code === 'REVERSAL_TRACK')).sort((a, b) => QUEUE_ORDER.indexOf(a.code) - QUEUE_ORDER.indexOf(b.code));
  });

  /** How often the sidebar counts reload while the tab is visible. */
  private static readonly POLL_MS = 45_000;

  constructor() {
    this.refresh();
    // pick up other people's changes; nothing runs while the tab is hidden, and returning to the tab reloads at once
    setInterval(() => { if (!document.hidden) this.refreshQueues(); }, SessionService.POLL_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.refreshQueues(); });
  }

  /** Reloads only the queue counts. Call after anything that moves a case. A failed reload keeps the numbers already shown. */
  refreshQueues(): void {
    this.api.queues().subscribe({ next: (q) => this.queues.set(q), error: () => undefined });
  }

  refresh(): void {
    this.api.me().subscribe({ next: (m) => this.me.set(m), error: () => this.me.set(null) });
    this.api.queues().subscribe({ next: (q) => this.queues.set(q), error: () => this.queues.set([]) });
  }
  can(...roles: string[]): boolean { return roles.some((r) => this.me()?.roles.includes(r)); }
  logout(): void { this.auth.logout(); }
}

import { Injectable } from '@angular/core';
import { AppConfig } from './models';

/** Runtime configuration loaded from /config.json so one build runs in every environment. */
@Injectable({ providedIn: 'root' })
export class ConfigService {
  private cfg!: AppConfig;
  async load(): Promise<void> {
    const res = await fetch('/config.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('Cannot load /config.json');
    this.cfg = await res.json();
  }
  get value(): AppConfig { return this.cfg; }
}

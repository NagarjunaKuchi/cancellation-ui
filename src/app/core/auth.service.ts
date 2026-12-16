import { Injectable, inject } from '@angular/core';
import Keycloak from 'keycloak-js';
import { ConfigService } from './config.service';

/** OIDC authorization-code flow with PKCE. Tokens stay in memory only (never localStorage/cookies). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly config = inject(ConfigService);
  private kc!: Keycloak;

  async init(): Promise<void> {
    const k = this.config.value.keycloak;
    this.kc = new Keycloak({ url: k.url, realm: k.realm, clientId: k.clientId });
    await this.kc.init({ onLoad: 'login-required', pkceMethod: 'S256', checkLoginIframe: false });
  }

  /** Returns a token valid for at least 30 more seconds, refreshing if needed. */
  async token(): Promise<string> {
    try { await this.kc.updateToken(30); } catch { await this.kc.login(); }
    return this.kc.token ?? '';
  }

  /** Display name and email from the ID token (the service /me holds only the name and roles). */
  profile(): { name: string; email: string } {
    const t = (this.kc?.tokenParsed ?? {}) as Record<string, unknown>;
    return { name: String(t['name'] ?? t['preferred_username'] ?? ''), email: String(t['email'] ?? '') };
  }

  logout(): void { void this.kc.logout({ redirectUri: window.location.origin }); }
}

import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SessionService } from '../core/session.service';
import { Icon } from './icon';

/** Header with the signed-in user and Logout, no side menu: the Submit Stop-listing and Reversal mockups. */
@Component({
  selector: 'app-plain-layout',
  imports: [RouterOutlet, Icon],
  template: `
    <a class="skip" href="#main">Skip to content</a>
    <header class="hdr">
      <div class="brandbar"><img src="img/nira-logo.png" alt="NIRA" class="logo" /><span class="sep"></span><span class="ptitle">NIRA Cancellation Services Portal</span></div>
      <div class="hdr-user"><span class="avatar"><app-icon name="user" [size]="18" /></span>
        <span class="uname"><strong>{{ s.profile().name || s.me()?.name }}</strong><small>{{ s.profile().email }}</small></span>
        <button type="button" class="btn outline" (click)="s.logout()"><app-icon name="logout" /> Logout</button></div>
    </header>
    <main id="main" class="plain"><router-outlet /></main>
  `,
})
export class PlainLayout { protected readonly s = inject(SessionService); }

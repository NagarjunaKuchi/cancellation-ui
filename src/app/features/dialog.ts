import { Component, input, output } from '@angular/core';

/** Modal shell used by the action pop-ups. Closes on the X and on Escape; content is projected. */
@Component({
  selector: 'app-dialog',
  template: `
    <div class="scrim" (click)="closed.emit()" (keydown.escape)="closed.emit()">
      <div class="dlg wide" role="dialog" aria-modal="true" [attr.aria-label]="heading()" (click)="$event.stopPropagation()" tabindex="-1">
        <div class="dlg-h"><h2>{{ heading() }}</h2><button type="button" class="x" aria-label="Close" (click)="closed.emit()">×</button></div>
        @if (sub()) { <p class="muted">{{ sub() }}</p> }
        <ng-content />
      </div>
    </div>
  `,
})
export class Dialog {
  readonly heading = input.required<string>();
  readonly sub = input('');
  readonly closed = output<void>();
}

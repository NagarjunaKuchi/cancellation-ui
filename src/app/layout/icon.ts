import { Component, input } from '@angular/core';

const PATHS: Record<string, string> = {
  list: 'M4 4h16v16H4z M8 9h8 M8 12h8 M8 15h5',
  id: 'M3 5h18v14H3z M7 10a2 2 0 1 0 0.01 0 M5 16c.6-1.6 1.8-2.5 3-2.5s2.4.9 3 2.5 M14 10h5 M14 14h4',
  mail: 'M3 6h18v12H3z M3 7l9 7 9-7',
  bank: 'M3 9l9-5 9 5 M5 10v8 M9 10v8 M15 10v8 M19 10v8 M3 20h18',
  undo: 'M9 7L4 12l5 5 M4 12h10a6 6 0 0 1 0 12',
  up: 'M12 19V5 M6 11l6-6 6 6',
  all: 'M4 6h16 M4 12h16 M4 18h16',
  inbox: 'M4 13l2-8h12l2 8v6H4z M4 13h5l1 2h4l1-2h5',
  plus: 'M12 5v14 M5 12h14',
  logout: 'M9 4H5v16h4 M16 8l4 4-4 4 M20 12H9',
  user: 'M12 12a4 4 0 1 0 0.01 0 M4 21c1-4 4-6 8-6s7 2 8 6',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7 M20 4v5h-5',
};

@Component({
  selector: 'app-icon',
  template: `<svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="d()" /></svg>`,
  styles: [':host{display:inline-flex}'],
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(16);
  protected d(): string { return PATHS[this.name()] ?? ''; }
}

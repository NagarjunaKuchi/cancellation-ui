import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { problemText } from './core/api.service';

describe('problemText', () => {
  it('shows the server detail and field messages', () => {
    const e = new HttpErrorResponse({ status: 422, error: { detail: 'Please correct the highlighted fields', details: ['reasonCode: not a valid reason'] } });
    expect(problemText(e)).toBe('Please correct the highlighted fields reasonCode: not a valid reason');
  });
  it('explains a network failure without raw output', () => {
    expect(problemText(new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') }))).toContain('Cannot reach the server');
  });
  it('asks the user to sign in again on 401', () => {
    expect(problemText(new HttpErrorResponse({ status: 401 }))).toContain('sign in again');
  });
  it('never leaks unexpected objects', () => {
    expect(problemText({ secret: 'x' })).toBe('Something went wrong.');
  });
});

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import * as M from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly cfg = inject(ConfigService);
  private u(path: string): string { return this.cfg.value.apiBase + path; }

  me(): Observable<M.Me> { return this.http.get<M.Me>(this.u('/me')); }
  queues(): Observable<M.QueueSummary[]> { return this.http.get<M.QueueSummary[]>(this.u('/queues')); }
  /** One page of a queue; search text, reason and status are applied by the server so they cover the whole queue, not just this page. */
  queueCases(code: string, page: number, f: { q?: string; reason?: string; status?: string } = {}, size = 20): Observable<M.Page<M.CaseListItem>> {
    const params: Record<string, string | number> = { page, size };
    if (f.q?.trim()) params['q'] = f.q.trim();
    if (f.reason) params['reason'] = f.reason;
    if (f.status) params['status'] = f.status;
    return this.http.get<M.Page<M.CaseListItem>>(this.u(`/queues/${encodeURIComponent(code)}/cases`), { params });
  }
  queueStatuses(code: string): Observable<string[]> { return this.http.get<string[]>(this.u(`/queues/${encodeURIComponent(code)}/statuses`)); }
  search(q: string): Observable<M.CaseListItem[]> { return this.http.get<M.CaseListItem[]>(this.u('/cases'), { params: { q } }); }
  detail(appId: string): Observable<M.CaseDetail> { return this.http.get<M.CaseDetail>(this.u(`/cases/${encodeURIComponent(appId)}`)); }
  act(appId: string, body: { action: string; expectedVersion: number; comment?: string; data?: Record<string, unknown>; documentIds?: string[] }) {
    return this.http.post<{ applicationId: string; status: string; version: number }>(this.u(`/cases/${encodeURIComponent(appId)}/actions`), body);
  }
  createCase(body: Record<string, unknown>, idempotencyKey: string) {
    return this.http.post<{ applicationId: string }>(this.u('/cases'), body, { headers: { 'Idempotency-Key': idempotencyKey } });
  }
  validateId(idValue: string, dateOfBirth: string | null): Observable<M.IdValidation> {
    return this.http.post<M.IdValidation>(this.u('/ids/validate'), { idValue, dateOfBirth });
  }
  idDetails(applicationId: string): Observable<M.IdDetails> { return this.http.get<M.IdDetails>(this.u(`/ids/by-case/${encodeURIComponent(applicationId)}`)); }
  workflow(): Observable<M.WorkflowDef> { return this.http.get<M.WorkflowDef>(this.u('/workflow')); }
  refData(type: string): Observable<M.RefItem[]> { return this.http.get<M.RefItem[]>(this.u(`/ref-data/${encodeURIComponent(type)}`)); }
  upload(file: File, docType: string): Observable<{ id: string; fileName: string }> {
    const f = new FormData(); f.append('file', file); f.append('docType', docType);
    return this.http.post<{ id: string; fileName: string }>(this.u('/documents'), f);
  }
  downloadDocument(id: string): Observable<Blob> { return this.http.get(this.u(`/documents/${id}/content`), { responseType: 'blob' }); }
  versions(): Observable<M.VersionInfo[]> { return this.http.get<M.VersionInfo[]>(this.u('/admin/workflow/versions')); }
  publish(version: number) { return this.http.post(this.u(`/admin/workflow/${version}/publish`), {}); }
  copyToDraft(version: number) { return this.http.post<{ version: number }>(this.u(`/admin/workflow/${version}/copy-to-draft`), {}); }
  validateWorkflow(def: unknown) { return this.http.post<{ errors: string[]; warnings: string[] }>(this.u('/admin/workflow/validate'), def); }
  saveDraft(def: unknown, comment: string) { return this.http.post<{ version: number; warnings: string[] }>(this.u('/admin/workflow/drafts'), def, { params: { comment } }); }
  upsertRef(type: string, code: string, body: { label: string; active: boolean; sortOrder: number; meta: Record<string, unknown> }) {
    return this.http.put(this.u(`/admin/ref-data/${type}/${encodeURIComponent(code)}`), body);
  }
  guestToken(dashboardId: string): Observable<{ token: string }> { return this.http.get<{ token: string }>(this.u('/reports/guest-token'), { params: { dashboard: dashboardId } }); }
}

/** Turns a failed HTTP call into text a person can act on; never shows raw server output. */
export function problemText(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    const p = e.error as M.ProblemDetail | null;
    const details = p?.details?.length ? ` ${p.details.join('; ')}` : '';
    if (e.status === 0) return 'Cannot reach the server. Check your connection and try again.';
    if (e.status === 401) return 'Your session has expired. Please sign in again.';
    return `${p?.detail ?? 'The request failed.'}${details}`;
  }
  return 'Something went wrong.';
}

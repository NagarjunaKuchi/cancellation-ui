export interface Me { id: string; name: string; roles: string[]; }
export interface QueueSummary { code: string; label: string; count: number; }
export interface Page<T> { items: T[]; total: number; page: number; size: number; }
export interface CaseListItem {
  applicationId: string; idType: string; idValueMasked: string; status: string; reasonCode: string;
  assignedToName: string | null; createdAt: string; stageDueAt: string | null;
  /** The reason given when a reversal was requested (a REVERSAL_REASON code); null before that. */
  reversalReasonCode?: string | null;
}
export interface Field {
  name: string; label: string; type: 'text' | 'longtext' | 'date' | 'boolean' | 'ref' | 'number';
  required: boolean; refType?: string; maxLength?: number; requiredWhen?: { field: string; equals: unknown };
  /** For a date: NOT_FUTURE (today or earlier) or NOT_PAST (today or later). */
  dateLimit?: 'NOT_FUTURE' | 'NOT_PAST' | null;
}
export interface Availability {
  code: string; label: string; enabled: boolean; reason: string | null; fields: Field[]; commentRequired: boolean;
  requiredDocuments: string[];
  /** Documents required only when a field has a given answer (e.g. the newspaper publication when a notice was not served). */
  documentWhen?: { field: string; equals: unknown; stage: string; categories: string[] } | null;
}
export interface CaseHeader {
  applicationId: string; idType: string; idValue: string; dateOfBirth: string | null; status: string; reasonCode: string;
  reasonComment: string | null; requestingEntity: string; requestingEntityOther: string | null; reporterName: string | null;
  assignedToId: string | null; assignedToName: string | null; assignedToRole: string | null; stageDueAt: string | null;
  closedAt: string | null; version: number; createdAt: string; workflowVersion: number;
}
export interface StageView {
  seq: number; stageCode: string; state: string; assignedToName: string | null; unitCode: string | null; openedAt: string;
  dueAt: string | null; extendedCount: number; outcome: string | null; comments: string | null; closedAt: string | null;
  data: Record<string, unknown>;
}
export interface EventView {
  eventSeq: number; action: string; fromStatus: string | null; toStatus: string | null; actorName: string | null;
  actorRole: string | null; comment: string | null; details: Record<string, unknown>; at: string;
}
export interface DocView { id: string; docType: string; fileName: string; sizeBytes: number; uploadedAt: string; }
export interface CaseDetail {
  header: CaseHeader; statusLabel: string; stages: StageView[]; events: EventView[]; documents: DocView[]; actions: Availability[];
}
export interface RefItem { code: string; label: string; active: boolean; sortOrder: number; meta: Record<string, unknown>; }
export interface IdValidation { status: 'VALID' | 'NOT_FOUND' | 'DECEASED' | 'ALREADY_OPEN'; idType: string | null; message: string; }
export interface IdDetails {
  idType: string; idValue: string; surname: string; givenName: string; otherName: string; registrationType: string; gender: string;
  maritalStatus: string; nationality: string; dateOfBirth: string; country: string; district: string; county: string; subCounty: string;
  parish: string; village: string; address: string; documents: string[];
}
export interface WorkflowStatus { code: string; label: string; }
export interface WorkflowDef { name: string; statuses: WorkflowStatus[]; actions: { code: string; label: string }[]; }
export interface ProblemDetail { code?: string; detail?: string; details?: string[]; }
export interface VersionInfo { version: number; state: string; comment: string | null; createdBy: string | null; createdAt: string; activatedAt: string | null; }
export interface AppConfig {
  apiBase: string;
  keycloak: { url: string; realm: string; clientId: string };
  reports?: { enabled: boolean; supersetDomain: string; dashboards: { id: string; label: string }[] };
}

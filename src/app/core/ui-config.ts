/** How workflow queues appear in the portal. The queues themselves come from the service (per role); this only names and orders them. */
export interface QueueUi { label: string; title: string; icon: 'list' | 'id' | 'mail' | 'bank' | 'undo' | 'up' | 'all' | 'inbox'; reasonHeading?: string; }

export const QUEUE_UI: Record<string, QueueUi> = {
  REVIEW: { label: 'Applications for Review', title: 'Applications for Review', icon: 'list' },
  INTERVIEW: { label: 'Flagged for Interview', title: 'Flagged for Interview', icon: 'id' },
  NOTICE: { label: 'Notice Sent to Cancel', title: 'Notice Sent to Cancel', icon: 'mail' },
  DISTRICT_REFERRED: { label: 'Sent to District', title: 'Sent to District', icon: 'bank' },
  DISTRICT: { label: 'District Review', title: 'District Review', icon: 'bank' },
  ESCALATED: { label: 'Escalated Applications', title: 'Escalated Applications', icon: 'up' },
  REVERSAL_TRACK: { label: 'Reversal of Cancellation', title: 'Applications for Reversal', icon: 'undo', reasonHeading: 'Reason for Reversal' },
  REVERSAL_DECISION: { label: 'Reversal for Approval', title: 'Applications for Reversal', icon: 'undo', reasonHeading: 'Reason for Reversal' },
  ALL: { label: 'All Applications', title: 'All Applications', icon: 'all' },
  SUBMITTED: { label: 'My Submissions', title: 'My Submissions', icon: 'inbox' },
};
/** Display order in the left navigation. REVERSAL_ELIGIBLE is not a menu item: the Request Reversal screen uses it. */
export const QUEUE_ORDER = ['REVIEW', 'INTERVIEW', 'NOTICE', 'DISTRICT_REFERRED', 'DISTRICT', 'ESCALATED', 'REVERSAL_TRACK', 'REVERSAL_DECISION', 'ALL', 'SUBMITTED'];

/** Help text and order for the Select Action list (mockup page 9). Actions not listed here still appear, after these, with no help text. */
export const ACTION_HINT: Record<string, string> = {
  ISSUE_NOTICE: 'Issue a notice of intention to cancel citizen registration.',
  CANCEL_DEFECT: 'Deactivate NIN/AIN due to a mismatch in gender indicator value present in NIN/AIN.',
  CANCEL_ALIEN: 'Deactivate AIN. Applicable only for aliens.',
  FLAG_INTERVIEW: 'Schedule an interview. Validity period applies.',
  FORWARD_DISTRICT: 'Send to a District office to collect district outcome.',
  ESCALATE: 'Further verification required in this case.',
  ED_APPROVE: 'Approve the reversal; the NIN/AIN is reactivated.',
  ED_APPROVE_REREG: 'Approve the reversal; the person must re-register.',
  ED_REJECT: 'Reject the reversal; the cancellation stands.',
  REJECT: 'No evidence to support cancellation. Reject the application and keep the NIN/AIN active.',
};
export const ACTION_ORDER = ['ISSUE_NOTICE', 'CANCEL_DEFECT', 'CANCEL_ALIEN', 'FLAG_INTERVIEW', 'FORWARD_DISTRICT', 'ESCALATE', 'REJECT', 'ED_APPROVE', 'ED_APPROVE_REREG', 'ED_REJECT'];

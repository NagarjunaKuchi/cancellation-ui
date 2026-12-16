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

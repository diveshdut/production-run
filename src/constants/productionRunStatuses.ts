export const PRODUCTION_RUN_STATUS_OPTIONS = [
  { text: 'Status', value: '' },
  { text: 'Created', value: 'PRUN_CREATED' },
  { text: 'Scheduled', value: 'PRUN_SCHEDULED' },
  { text: 'Confirmed', value: 'PRUN_DOC_PRINTED' },
  { text: 'Running', value: 'PRUN_RUNNING' },
  { text: 'Completed', value: 'PRUN_DOC_COMPLETED' },
  { text: 'Closed', value: 'PRUN_CLOSED' },
  { text: 'Cancelled', value: 'PRUN_CANCELLED' },
] as const;

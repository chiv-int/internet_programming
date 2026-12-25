export type JobStatus = 'queued' | 'printing' | 'retrying' | 'done' | 'failed';

export interface PrintJob {
  id: number;
  fileName: string;
  pages: number;
  printed: number;
  status: JobStatus;
  attempts: number;
  error: string | null;
  createdAt: Date;
  finishedAt: Date | null;
  version: number;
}

export type JobMessage =
  { type: 'job'; data: PrintJob } | { type: 'removed'; data: { id: number } };

export const FINISHED: JobStatus[] = ['done', 'failed'];

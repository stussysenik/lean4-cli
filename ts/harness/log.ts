// Append-only, seq-monotonic ProcessLog. "Going back is a fork, never an edit."
// The transcript is a value; history is unrewritable.

import { refusal, type Refusal } from './refusals.js';

export interface ProcessLogEntry {
  readonly seq: number;
  readonly t: string; // ISO timestamp
  readonly specPath: string;
  readonly specHash: string;
  readonly verdict: Verdict;
  readonly detail: string;
}

export type Verdict = 'VERIFIED' | 'REJECTED';

export interface ProcessLog {
  readonly entries: readonly ProcessLogEntry[];
}

export function emptyLog(): ProcessLog {
  return { entries: [] };
}

export interface AppendOk {
  readonly kind: 'appended';
  readonly entry: ProcessLogEntry;
  readonly log: ProcessLog;
}
export type AppendResult = AppendOk | Refusal;

// Append auto-advances seq — you cannot append "behind" the head. This is the
// mechanical enforcement of "going back is a fork": the only legal append is the
// next seq. (Replay/rewrite of an existing seq is refused at the read layer.)
export function append(
  log: ProcessLog,
  entry: Omit<ProcessLogEntry, 'seq' | 't'>,
  now: () => string = () => new Date().toISOString(),
): AppendResult {
  const lastSeq = log.entries.length === 0 ? 0 : log.entries[log.entries.length - 1]!.seq;
  const seq = lastSeq + 1;
  const full: ProcessLogEntry = { seq, t: now(), ...entry };
  return { kind: 'appended', entry: full, log: { entries: [...log.entries, full] } };
}

// Replaying an existing seq is refused — history is unrewritable. This is where
// log_readonly actually fires: a second entry claiming an existing seq is a fork.
export function isSeqTaken(log: ProcessLog, seq: number): boolean {
  return log.entries.some((e) => e.seq === seq);
}

export function refuseIfReplay(log: ProcessLog, seq: number): Refusal | null {
  return isSeqTaken(log, seq)
    ? refusal(
        'log_readonly',
        `seq ${seq} already recorded at ${log.entries.find((e) => e.seq === seq)!.t}`,
        'History is append-only. Start a new entry (a fork), do not rewrite.',
      )
    : null;
}

// Pure fold — same log, same state. Deterministic projection.
export interface FoldState {
  readonly count: number;
  readonly verified: number;
  readonly rejected: number;
  readonly last: ProcessLogEntry | null;
}

export function foldLog(log: ProcessLog): FoldState {
  let verified = 0;
  let rejected = 0;
  for (const e of log.entries) {
    if (e.verdict === 'VERIFIED') verified++;
    else rejected++;
  }
  return {
    count: log.entries.length,
    verified,
    rejected,
    last: log.entries.length === 0 ? null : log.entries[log.entries.length - 1]!,
  };
}

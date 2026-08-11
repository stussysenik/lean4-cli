// Dispatch — routes a typed Intent to its handler. The only place verbs turn
// into effects. Every path returns dispatched | refused (never throws).

import { type Intent, resolveLeanTarget } from './intent.js';
import { type ModeProfile } from './modes.js';
import { type ProcessLog, type Verdict, append } from './log.js';
import { refusal, type Refusal } from './refusals.js';
import { runLeanGate, formatCertificate, NOT_PROVEN, type GateSuccess } from './lean-gate.js';

export interface Dispatched {
  readonly kind: 'dispatched';
  readonly summary: string;
  readonly exitCode: number;
  readonly log: ProcessLog;
}
export type DispatchResult = Dispatched | Refusal;

// Mutable ref to the session process log. One log per CLI invocation (disk is
// memory — a real factory persists this; the slice keeps it in-session).
export interface Session {
  log: ProcessLog;
}

export function dispatchIntent(session: Session, intent: Intent, mode: ModeProfile): DispatchResult {
  switch (intent.verb) {
    case 'lean':
      return dispatchLean(session, intent.args[0]!);

    case 'status':
      return dispatchStatus(session);

    case 'help':
      return dispatchHelp();

    // These verbs belong to the broader Valoric harness. In this slice they are
    // refused by name — follow-on deltas, not built in M0. Honest, not silent.
    case 'verify':
    case 'deliver':
    case 'review':
    case 'promote':
      return refusal(
        'intents_ambiguous',
        `${intent.verb} is not built in this slice.`,
        `Available now: lean, status, help. \`${intent.verb}\` arrives in a later phase.`,
      );
  }
}

function dispatchLean(session: Session, arg: string): DispatchResult {
  const resolved = resolveLeanTarget(arg);
  if ('kind' in resolved) return resolved; // refusal

  const result = runLeanGate(resolved.path);
  if (result.kind !== 'ok') return result; // refusal (sorry_detected | lean_rejected | file_not_found)

  const { verdict, certificate } = result as GateSuccess;
  const exitCode = verdict.verdict === 'VERIFIED' ? 0 : 1;

  const summary =
    verdict.verdict === 'VERIFIED'
      ? [`VERIFIED ${resolved.path}`, `  ${formatCertificate(certificate)}`].join('\n')
      : [
          `REJECTED ${resolved.path}`,
          `  ${verdict.goal ?? verdict.diagnostics[0]?.message ?? ''}`,
        ].join('\n');

  const appendResult = append(session.log, {
    specPath: resolved.path,
    specHash: certificate.specHash,
    verdict: verdict.verdict as Verdict,
    detail: verdict.verdict === 'VERIFIED' ? formatCertificate(certificate) : verdict.goal ?? '',
  });
  // append() always succeeds (auto-advances seq); the only failure mode is a
  // replay, which append() cannot produce. Guard anyway for the type contract.
  if (appendResult.kind !== 'appended') return appendResult;

  session.log = appendResult.log;
  const out: Dispatched = { kind: 'dispatched', summary, exitCode, log: appendResult.log };
  return out;
}

function dispatchStatus(session: Session): DispatchResult {
  const f = session.log;
  const summary = [
    `mode: build`,
    `log entries: ${f.entries.length}`,
    lastLine(session),
    '',
    'NOT PROVEN:',
    ...NOT_PROVEN.map((p) => `  - ${p}`),
  ].join('\n');

  return { kind: 'dispatched', summary, exitCode: 0, log: session.log };
}

function dispatchHelp(): DispatchResult {
  const summary = [
    'lean4-cli — a Lean4-gated harness',
    '',
    'Usage: v <verb> [args]',
    '  lean <spec.lean>   verify a Lean4 spec (strict: no sorry/axiom)',
    '  status             session log + what the gate does NOT prove',
    '  help               this message',
    '',
    'Gates are honest: they print NOT PROVEN and the kernel is the judge.',
  ].join('\n');
  return { kind: 'dispatched', summary, exitCode: 0, log: { entries: [] } };
}

function lastLine(session: Session): string {
  const last = session.log.entries[session.log.entries.length - 1];
  return last ? `last: #${last.seq} ${last.verdict} ${last.specPath}` : 'last: (none)';
}

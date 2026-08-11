// Dispatch — routes a typed Intent to its handler. The only place verbs turn
// into effects. Every path returns dispatched | refused (never throws).

import { type Intent, resolveLeanTarget } from './intent.js';
import { type ModeProfile } from './modes.js';
import { type ProcessLog, type Verdict, append } from './log.js';
import { refusal, type Refusal } from './refusals.js';
import { runLeanGate, formatCertificate, NOT_PROVEN, type GateSuccess } from './lean-gate.js';
import { renderVerified, renderRefused } from './render.js';
import { dispatchInit, type ScaffoldOk } from './init.js';
import { dispatchVerify, type VerifyOutcome } from './verify-all.js';

export interface Dispatched {
  readonly kind: 'dispatched';
  readonly summary: string;
  readonly exitCode: number;
  readonly log: ProcessLog;
}
// Every verb path returns one of these. `init`/`verify` have their own result
// shapes (scaffold summary / batch outcome); the rest are dispatched | refused.
export type DispatchResult = Dispatched | Refusal | ScaffoldOk | VerifyOutcome;

// Mutable ref to the session process log. One log per CLI invocation (disk is
// memory — a real factory persists this; the slice keeps it in-session).
export interface Session {
  log: ProcessLog;
}

export function dispatchIntent(session: Session, intent: Intent, _mode: ModeProfile): DispatchResult {
  switch (intent.verb) {
    case 'lean':
      return dispatchLean(session, intent.args[0]!);

    case 'init':
      return dispatchInit(intent.args[0]!);

    case 'verify':
      return dispatchVerify();

    case 'status':
      return dispatchStatus(session);

    case 'help':
      return dispatchHelp();

    // These verbs belong to the broader Valoric harness. In this slice they are
    // refused by name — follow-on deltas, not built in M0. Honest, not silent.
    case 'deliver':
    case 'review':
    case 'promote':
      return refusal(
        'intents_ambiguous',
        `${intent.verb} is not built in this slice.`,
        `Available now: lean, init, verify, status, help. \`${intent.verb}\` arrives in a later phase.`,
      );
  }
}

function dispatchLean(session: Session, arg: string): DispatchResult {
  const resolved = resolveLeanTarget(arg);
  if ('kind' in resolved) {
    // Domain refusal (file not found / not .lean) — render it, still exit 1.
    const r = renderRefused(arg, resolved);
    return { kind: 'dispatched', summary: r.lines.join('\n'), exitCode: 1, log: session.log };
  }

  const result = runLeanGate(resolved.path);
  if (result.kind !== 'ok') {
    // Gate refusal (sorry_detected | lean_rejected) — render through the same
    // display layer as success so every verdict reads alike. Exit 1.
    const r = renderRefused(resolved.path, result);
    return { kind: 'dispatched', summary: r.lines.join('\n'), exitCode: 1, log: session.log };
  }

  const { verdict, certificate } = result as GateSuccess;
  const rendered = renderVerified(resolved.path, certificate);
  const summary = rendered.lines.join('\n');

  const appendResult = append(session.log, {
    specPath: resolved.path,
    specHash: certificate.specHash,
    verdict: verdict.verdict as Verdict,
    detail: formatCertificate(certificate),
  });
  // append() always succeeds (auto-advances seq); the only failure mode is a
  // replay, which append() cannot produce. Guard anyway for the type contract.
  if (appendResult.kind !== 'appended') {
    const r = renderRefused(resolved.path, appendResult);
    return { kind: 'dispatched', summary: r.lines.join('\n'), exitCode: 1, log: session.log };
  }

  session.log = appendResult.log;
  return { kind: 'dispatched', summary, exitCode: 0, log: appendResult.log };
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
    '  lean <spec.lean>   verify one Lean4 spec -> VERIFIED or REJECTED + certificate',
    '  verify             verify ALL specs in specs/ (the CI / pre-commit command)',
    '  init <name>        scaffold a fresh verified project (lakefile + seeded spec)',
    '  status             session log + what the gate does NOT prove',
    '  help               this message',
    '',
    'Gates are honest: they print NOT PROVEN and the kernel is the judge.',
    'Start a project:  lean4-cli init my-project',
  ].join('\n');
  return { kind: 'dispatched', summary, exitCode: 0, log: { entries: [] } };
}

function lastLine(session: Session): string {
  const last = session.log.entries[session.log.entries.length - 1];
  return last ? `last: #${last.seq} ${last.verdict} ${last.specPath}` : 'last: (none)';
}

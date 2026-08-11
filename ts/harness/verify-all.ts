// `verify` — run the Lean4 gate on EVERY spec in the current project. The
// day-to-day CI command: wire it to a pre-commit hook or a pipeline. It reuses
// the exact kernel path as `lean <file>`, so this is not a weaker check — the
// same gate, batched. Exits 0 only if ALL specs are VERIFIED.

import { globSync } from 'node:fs';
import { join } from 'node:path';
import { cwd } from 'node:process';
import { runLeanGate, type GateResult, type GateSuccess } from './lean-gate.js';
import { renderVerified, renderRefused } from './render.js';

export interface VerifyOutcome {
  readonly kind: 'verify_done';
  readonly checked: number;
  readonly passed: number;
  readonly failed: number;
  readonly summary: string;
  readonly exitCode: number;
}

export function dispatchVerify(): VerifyOutcome {
  const root = cwd();
  // specs/**/*.lean, sorted for deterministic output (the tool's whole point).
  const files = globSync(join(root, 'specs', '**', '*.lean')).sort();

  if (files.length === 0) {
    return {
      kind: 'verify_done',
      checked: 0,
      passed: 0,
      failed: 0,
      summary:
        'No specs found. Put Lean4 specs in specs/**/*.lean, then run `lean4-cli verify`.',
      exitCode: 0,
    };
  }

  // One kernel spawn per spec, then render from the captured result. Never run
  // the gate twice for the same file.
  const results: { path: string; result: GateResult }[] = [];
  for (const file of files) {
    results.push({ path: file, result: runLeanGate(file) });
  }

  const passed = results.filter((r) => r.result.kind === 'ok').length;
  const failed = results.length - passed;

  const lines: string[] = [];
  lines.push(`=== verify — ${results.length} spec(s) in ${root} ===`);
  lines.push('');
  for (const { path, result } of results) {
    const rendered =
      result.kind === 'ok'
        ? renderVerified(path, (result as GateSuccess).certificate)
        : renderRefused(path, result);
    lines.push(rendered.lines.join('\n'));
    lines.push('');
  }
  lines.push(`checked ${results.length} · passed ${passed} · failed ${failed}`);
  if (failed > 0) {
    lines.push('SOME SPECS REJECTED — the kernel refused at least one proof.');
  } else {
    lines.push('ALL SPECS VERIFIED.');
  }

  return {
    kind: 'verify_done',
    checked: results.length,
    passed,
    failed,
    summary: lines.join('\n'),
    exitCode: failed === 0 ? 0 : 1,
  };
}

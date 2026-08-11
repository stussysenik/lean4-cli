// The Lean4 gate — the heart of the harness. Spawns the Lean kernel, collects a
// binary verdict, and emits a verification certificate (or an honest rejection
// with the exact diagnostic). The kernel is the judge; this module only asks.

import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { refusal, type Refusal } from './refusals.js';
import { type Verdict } from './log.js';

export interface LeanDiagnostic {
  readonly severity: 'error' | 'warning' | 'info';
  readonly message: string;
  readonly file: string;
}

export interface LeanVerdict {
  readonly verdict: Verdict;
  readonly diagnostics: readonly LeanDiagnostic[];
  readonly goal: string | null; // the first unsolved goal / error, if any
}

export interface Certificate {
  readonly specHash: string;
  readonly verdict: Verdict;
  readonly t: string;
  readonly goalsClosed: string;
}

export interface GateSuccess {
  readonly kind: 'ok';
  readonly verdict: LeanVerdict;
  readonly certificate: Certificate;
}
export type GateResult = GateSuccess | Refusal;

// --- Strict precheck (Axle-style): refuse sorry/admit/axiom BEFORE the kernel.
// A lax gate is a defect. We scan tokens, skipping line comments and strings.
function strictPrecheck(src: string): Refusal | null {
  // Remove block comments, then line comments, then strings — so we never
  // flag the words inside comments/docs.
  const stripped = src
    .replace(/-\/[\s\S]*?-\//g, ' ') // block comments  /- ... -/
    .replace(/--.*$/gm, ' ') // line comments
    .replace(/"(?:[^"\\]|\\.)*"/g, ' '); // strings
  const banned = ['sorry', 'admit', 'axiom'] as const;
  for (const word of banned) {
    const re = new RegExp(`\\b${word}\\b`);
    if (re.test(stripped)) {
      return refusal(
        'sorry_detected',
        `Strict check: found \`${word}\` in spec. Proofs must be complete.`,
        `Remove \`${word}\` and supply a real proof, or the spec is not proven.`,
      );
    }
  }
  return null;
}

export function specHash(specPath: string): string {
  const bytes = readFileSync(specPath);
  return createHash('sha256').update(bytes).digest('hex').slice(0, 12);
}

// Run `lean <file>` as a subprocess and parse its diagnostics. This is the
// honest, robust path: the kernel typechecks, and we read what it reports.
// Exit code 0 + no errors → the kernel is satisfied.
function runLean(specPath: string): {
  stdout: string;
  stderr: string;
  status: number | null;
  diagnostics: LeanDiagnostic[];
} {
  const dir = dirname(specPath);
  const res = spawnSync('lean', [specPath], {
    cwd: dir,
    encoding: 'utf8',
    // Lean can take a moment on first load of a project; be generous but bounded.
    timeout: 120_000,
  });

  const stdout = res.stdout ?? '';
  const stderr = res.stderr ?? '';
  const status = res.status ?? 1;
  const diagnostics = parseDiagnostics(stdout + '\n' + stderr);
  return { stdout, stderr, status, diagnostics };
}

// Lean's diagnostic format: `<file>:<line>:<col>: <severity>: <message>`
function parseDiagnostics(out: string): LeanDiagnostic[] {
  const diagRe = /^(.+?):(\d+):\d+:\s+(error|warning|info):\s+(.+)$/;
  const diags: LeanDiagnostic[] = [];
  for (const line of out.split('\n')) {
    const m = diagRe.exec(line);
    if (m) {
      diags.push({
        file: m[1]!,
        severity: m[2] as 'error' | 'warning' | 'info',
        message: m[4]!.trim(),
      });
    }
  }
  return diags;
}

export function runLeanGate(
  specPath: string,
  now: () => string = () => new Date().toISOString(),
): GateResult {
  const abs = resolve(specPath);

  // 1. Existence + extension are enforced by the intent layer; re-check cheaply.
  try {
    statSync(abs);
  } catch {
    return refusal('file_not_found', `No such file: ${abs}`, 'Check the path and try again.');
  }

  // 2. Strict precheck — sorry/admit/axiom refused before spawning the kernel.
  const src = readFileSync(abs, 'utf8');
  const pre = strictPrecheck(src);
  if (pre) return pre;

  // 3. Ask the kernel.
  const { status, diagnostics } = runLean(abs);
  const errors = diagnostics.filter((d) => d.severity === 'error');

  const verdict: Verdict = status === 0 && errors.length === 0 ? 'VERIFIED' : 'REJECTED';

  // 4. Build the certificate (success) or surface the exact failure (rejected).
  const hash = specHash(abs);
  const t = now();

  if (verdict === 'VERIFIED') {
    const certificate: Certificate = {
      specHash: hash,
      verdict,
      t,
      goalsClosed: 'all',
    };
    return {
      kind: 'ok',
      verdict: { verdict, diagnostics, goal: null },
      certificate,
    };
  }

  // REJECTED — report the exact diagnostic so the user knows *what* failed.
  const goal = errors[0]?.message ?? diagnostics[0]?.message ?? '(no diagnostic captured)';
  return refusal(
    'lean_rejected',
    `Lean rejected ${abs}: ${goal}`,
    'Fix the error above and re-run. The kernel is the judge — there is no override.',
  );
}

export function formatCertificate(c: Certificate): string {
  return `VC:${c.specHash}:${c.verdict}:${c.t}:${c.goalsClosed}`;
}

// What the gate does NOT prove — printed honestly on every run (NOT PROVEN).
export const NOT_PROVEN = [
  'extraction (code is verified, not yet emitted)',
  'proof search / Pantograph (raw kernel check only)',
  'termination (Lean enforces this for computable defs; not separately reported)',
  'TS/Haxe conformance (Lean verifies the model, not foreign source)',
] as const;

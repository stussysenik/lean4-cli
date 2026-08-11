// Display layer — the only place a verdict becomes human text. Kept separate
// from the gate (which produces data) so the presentation can change without
// touching the kernel contract. Notion-level craft lives here: every line a
// person actually reads.

import { formatCertificate, type Certificate } from './lean-gate.js';
import { type Refusal } from './refusals.js';

export interface Rendered {
  readonly lines: readonly string[];
}

// ✔ / ✘ are the first thing a reader scans; keep them glued to the verdict
// word so the eye never has to hunt. One marker for the whole binary.
const MARK = { VERIFIED: '✔', REJECTED: '✘' } as const;

export function renderVerified(specPath: string, cert: Certificate): Rendered {
  return {
    lines: [
      `${MARK.VERIFIED} VERIFIED  ${specPath}`,
      `  certificate  ${formatCertificate(cert)}`,
      `  goals        all closed · sorry-free`,
    ],
  };
}

// A refusal is the gate saying "no" — sorry detected, kernel rejected, file
// missing. Same ✘ treatment as a kernel rejection so every failure reads alike.
export function renderRefused(specPath: string, refusal: Refusal): Rendered {
  return {
    lines: [
      `${MARK.REJECTED} ${refusal.name}  ${specPath}`,
      `  ${refusal.reason}`,
      `  → ${refusal.question}`,
    ],
  };
}

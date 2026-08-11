// `init` — scaffold a fresh verified project from nothing. The onboarding seam:
// one command from zero to a working Lean4-gated project an engineer can put
// specs into. Data-oriented: the scaffold text is data, logic is just write +
// refuse-if-exists.

import { mkdirSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { refusal, type Refusal } from './refusals.js';

export interface ScaffoldOk {
  readonly kind: 'scaffold_ok';
  readonly projectPath: string;
  readonly summary: string;
  readonly exitCode: number;
}
export type InitResult = ScaffoldOk | Refusal;

// The seeded spec bundled with the tool — `init` copies this into every new
// scaffold so day one proves a real domain invariant, not a stub. Single source
// of truth: specs/m4/publish-workflow.lean.
function bundledSpecPath(): string {
  // dist/cli.mjs (or ts/harness/init.ts in dev) -> package root -> specs/m4/.
  const here = fileURLToPath(new URL('.', import.meta.url));
  const root = join(here, '..');
  return join(root, 'specs', 'm4', 'publish-workflow.lean');
}

const LAKEFILE = `import Lake
open Lake DSL

package "verified-project" {
  -- Lean4 project root. The gate spawns the \`lean\` kernel on each spec; this
  -- file marks the directory as a real Lean project.
}

require leanprover/lean4 from git "https://github.com/leanprover/lean4" @ "v4.33.0"
`;

const VERIFY_SH = `#!/usr/bin/env bash
# Verify every spec in this project. Exits 0 only if ALL specs are VERIFIED.
# Wire this to CI or a pre-commit hook — the kernel is the judge, no override.
set -euo pipefail

cd "$(dirname "$0")"
lean4-cli verify
`;

const README = `# Verified project

This project is gated by [lean4-cli](https://github.com): every spec in
\`specs/\` is **verified-or-rejected by the Lean4 theorem prover** —
deterministically, not "looked right."

## Use

\`\`\`bash
lean4-cli lean specs/<name>.lean   # verify one spec -> VERIFIED or REJECTED
lean4-cli verify                    # verify ALL specs (the CI command)
lean4-cli status                    # session log + what the gate does NOT prove
\`\`\`

## The honest boundary

Lean4 verifies **models** of your domain logic (state machines, permissions,
invariants), not IO or adapters. Put the bounded pure core — the decisions
where a bug *hurts* — in \`specs/\` as Lean models + proofs. Everything else
gets types + tests.

## Add a spec

1. Write \`specs/<name>.lean\` — a Lean model + real proof (no \`sorry\`).
2. \`lean4-cli lean specs/<name>.lean\` — the kernel verdicts it.
3. \`lean4-cli verify\` — confirm the whole project is still green.
`;

export function dispatchInit(name: string): InitResult {
  if (name.trim() === '') {
    return refusal(
      'intents_ambiguous',
      'init needs a project name.',
      'Try `init <name>` — e.g. `init my-project`.',
    );
  }

  const projectPath = resolve(name);

  if (existsSync(projectPath)) {
    return refusal(
      'dir_exists',
      `Already a file or directory here: ${projectPath}`,
      'Pick a new name, or remove the existing one. init never clobbers.',
    );
  }

  const specsDir = join(projectPath, 'specs');
  mkdirSync(specsDir, { recursive: true });

  // Seed the specs dir with the bundled domain spec (single source of truth).
  const seedSrc = bundledSpecPath();
  const seedDest = join(specsDir, 'publish-workflow.lean');
  try {
    copyFileSync(seedSrc, seedDest);
  } catch {
    return refusal(
      'scaffold_failed',
      `Could not copy the bundled spec from ${seedSrc}.`,
      'Is the tool installed with its specs/ directory? (npm install -g lean4-cli)',
    );
  }

  writeFileSync(join(projectPath, 'lakefile.lean'), LAKEFILE);
  const verifyPath = join(projectPath, 'verify.sh');
  writeFileSync(verifyPath, VERIFY_SH);
  writeFileSync(join(projectPath, 'README.md'), README);

  const summary = [
    `✔ scaffolded verified project: ${projectPath}`,
    '',
    'tree:',
    '  lakefile.lean            Lean project root',
    '  verify.sh                CI entry point (runs `lean4-cli verify`)',
    '  README.md                how to use it',
    '  specs/',
    '    publish-workflow.lean  seeded domain spec (proves itself on day one)',
    '',
    'next:',
    `  cd ${name}`,
    '  lean4-cli lean specs/publish-workflow.lean   # -> VERIFIED',
    '  bash verify.sh                               # -> all green',
    '',
    'Then add your own specs to specs/ and run `lean4-cli verify`.',
  ].join('\n');

  return { kind: 'scaffold_ok', projectPath, summary, exitCode: 0 };
}

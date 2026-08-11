// Boundary parser — the only place raw input becomes a typed Intent.
// Downstream code never sees a raw string. Closed vocabulary of verbs.

import { refusal } from './refusals.js';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Closed verb set. Adding a verb is a registry decision (Valoric discipline).
// `lean` is the new verb this harness introduces.
export type Verb = 'verify' | 'deliver' | 'review' | 'promote' | 'status' | 'help' | 'lean' | 'init';

export interface Intent {
  readonly kind: 'intent';
  readonly verb: Verb;
  readonly args: readonly string[];
}

export type ParseResult = Intent | ReturnType<typeof refusal>;

const VERBS: readonly Verb[] = ['verify', 'deliver', 'review', 'promote', 'status', 'help', 'lean', 'init'];

// status, help & verify take no args; everything else takes one or more.
// `verify` checks the current project's specs (no target arg); `init` needs a
// project name, so it is one-or-more.
function arityFor(verb: Verb): 'zero' | 'one-or-more' {
  return verb === 'status' || verb === 'help' || verb === 'verify' ? 'zero' : 'one-or-more';
}

export function parseUtterance(utterance: string): ParseResult {
  const parts = utterance.trim().split(/\s+/);
  const verb = parts[0];

  if (!verb || parts.length === 0) {
    return refusal(
      'intents_unknown',
      'Empty utterance.',
      'What do you want to do? Try `lean <spec.lean>`, `init <name>`, `verify`, `status`, or `help`.',
    );
  }

  if (!VERBS.includes(verb as Verb)) {
    return refusal(
      'intents_unknown',
      `Unknown verb "${verb}".`,
      `Valid verbs: ${VERBS.join(', ')}. Which one did you mean?`,
    );
  }

  const v = verb as Verb;
  const args = parts.slice(1);

  if (arityFor(v) === 'zero' && args.length > 0) {
    return refusal(
      'intents_ambiguous',
      `${v} takes no arguments, got ${args.length}.`,
      `Use \`${v}\` alone, or pick a verb that takes an argument.`,
    );
  }
  if (arityFor(v) === 'one-or-more' && args.length === 0) {
    return refusal(
      'intents_ambiguous',
      `${v} needs an argument.`,
      `Try \`${v} <target>\`.`,
    );
  }

  return { kind: 'intent', verb: v, args };
}

// Domain-level validation for the `lean` verb — file exists, is .lean.
// Returns the resolved absolute path, or a Refusal.
export function resolveLeanTarget(arg: string): { path: string } | ReturnType<typeof refusal> {
  const path = resolve(arg);
  if (!existsSync(path)) {
    return refusal('file_not_found', `No such file: ${path}`, 'Check the path and try again.');
  }
  if (!path.endsWith('.lean')) {
    return refusal(
      'not_lean_file',
      `Not a .lean file: ${path}`,
      'The lean verb checks Lean4 specs — point it at a `.lean` file.',
    );
  }
  return { path };
}

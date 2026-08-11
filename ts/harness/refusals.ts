// Refusal names — a closed vocabulary. Every boundary returns one of these
// instead of throwing. A refusal is a name, a reason, and a clarifying question.

export type RefusalName =
  | 'intents_unknown'
  | 'intents_ambiguous'
  | 'file_not_found'
  | 'not_lean_file'
  | 'sorry_detected'
  | 'lean_rejected'
  | 'log_readonly'
  | 'mode_unknown'
  | 'dir_exists'
  | 'scaffold_failed';

export interface Refusal {
  readonly kind: 'refused';
  readonly name: RefusalName;
  readonly reason: string;
  readonly question: string;
}

export function refusal(
  name: RefusalName,
  reason: string,
  question: string,
): Refusal {
  return { kind: 'refused', name, reason, question };
}

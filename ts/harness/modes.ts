// Mode profiles — a contract rendered into a prompt / execution envelope.
// Frozen registry. Each mode declares what it writes and where it stops.

export interface ModeProfile {
  readonly name: string;
  readonly purpose: string;
  readonly writes: boolean; // may this mode mutate disk?
  readonly stop: string; // hard stop condition
}

export type ModeName = 'plan' | 'build' | 'autoresearch' | 'agent';

export const MODES: Record<ModeName, ModeProfile> = {
  plan: {
    name: 'plan',
    purpose: 'Explore and specify. No writes.',
    writes: false,
    stop: 'Stop before any file write.',
  },
  build: {
    name: 'build',
    purpose: 'Implement one verified unit. Writes allowed, gates enforced.',
    writes: true,
    stop: 'Stop when the unit’s gate prints exit 0.',
  },
  autoresearch: {
    name: 'autoresearch',
    purpose: 'Unattended Lean-gated generation. Writes allowed, strictest gates.',
    writes: true,
    stop: 'Stop on first REJECTED, or after one VERIFIED unit.',
  },
  agent: {
    name: 'agent',
    purpose: 'Broad agentic work. Writes allowed, full gate suite.',
    writes: true,
    stop: 'Stop when the user’s stated outcome is verified.',
  },
};

export const DEFAULT_MODE: ModeName = 'build';

export function isMode(s: string): s is ModeName {
  return Object.prototype.hasOwnProperty.call(MODES, s);
}

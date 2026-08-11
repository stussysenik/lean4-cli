// Front door. One utterance in, a verdict out, exits with the gate's code.
// Mirrors the Valoric harness: parseArgs → openSession → parseUtterance →
// dispatchIntent → append log → print → process.exit(code).

import { parseUtterance } from './intent.js';
import { dispatchIntent, type Session } from './dispatch.js';
import { DEFAULT_MODE, MODES } from './modes.js';
import { getVersion } from './version.js';

function parseArgs(argv: string[]): { mode: string; utterance: string; version: boolean } {
  let mode: string = DEFAULT_MODE;
  let version = false;
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === undefined) continue; // noUncheckedIndexedAccess: length guarantees this never fires.
    if (a === '--mode') {
      mode = argv[++i] ?? DEFAULT_MODE;
    } else if (a === '--version' || a === '-v') {
      version = true;
    } else {
      rest.push(a);
    }
  }
  return { mode, utterance: rest.join(' '), version };
}

function main(argv: string[]): number {
  const { mode: modeName, utterance, version } = parseArgs(argv);

  if (version) {
    console.log(`lean4-cli ${getVersion()}`);
    return 0;
  }

  if (!(modeName in MODES)) {
    console.error(`Unknown mode "${modeName}". Valid: ${Object.keys(MODES).join(', ')}.`);
    return 1;
  }
  const mode = MODES[modeName as keyof typeof MODES];

  const session: Session = { log: { entries: [] } };

  const parsed = parseUtterance(utterance);
  if (parsed.kind === 'refused') {
    console.error(`[${parsed.name}] ${parsed.reason}\n? ${parsed.question}`);
    return 1;
  }

  const result = dispatchIntent(session, parsed, mode);
  if (result.kind === 'refused') {
    console.error(`[${result.name}] ${result.reason}\n? ${result.question}`);
    return 1;
  }

  // init / verify return their own result shapes — print the summary, exit by
  // their code. The `dispatched` verbs share the same shape, so this covers all.
  console.log(result.summary);
  return result.exitCode;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-argument
process.exit(main(process.argv.slice(2)));

// Unit tests for the harness core (node:test). Cheap signals first — the real
// stress test of logic that a screenshot never catches.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { append, emptyLog, foldLog, isSeqTaken, refuseIfReplay, type AppendResult } from './log.js';
import { parseUtterance } from './intent.js';

// Narrow the discriminated union: append() always succeeds in these tests, and
// the guard gives us AppendOk (with .log/.entry) instead of the union.
function assertAppended(r: AppendResult): asserts r is Extract<AppendResult, { kind: 'appended' }> {
  assert.equal(r.kind, 'appended');
}

test('append advances seq monotonically', () => {
  let log = emptyLog();
  const r1 = append(log, { specPath: 'a', specHash: 'h', verdict: 'VERIFIED', detail: '' });
  assertAppended(r1);
  log = r1.log;
  assert.equal(r1.entry.seq, 1);

  const r2 = append(log, { specPath: 'b', specHash: 'h', verdict: 'REJECTED', detail: '' });
  assertAppended(r2);
  log = r2.log;
  assert.equal(r2.entry.seq, 2);

  assert.equal(foldLog(log).count, 2);
  assert.equal(foldLog(log).verified, 1);
  assert.equal(foldLog(log).rejected, 1);
});

test('replaying an existing seq is refused (log_readonly)', () => {
  let log = emptyLog();
  const r = append(log, { specPath: 'a', specHash: 'h', verdict: 'VERIFIED', detail: '' });
  assertAppended(r);
  log = r.log;
  assert.equal(isSeqTaken(log, 1), true);
  const refusal = refuseIfReplay(log, 1);
  assert.ok(refusal, 'expected a replay refusal');
  assert.equal(refusal!.name, 'log_readonly');
});

test('parseUtterance: unknown verb → intents_unknown', () => {
  const r = parseUtterance('fly away');
  assert.equal(r.kind, 'refused');
  if (r.kind === 'refused') assert.equal(r.name, 'intents_unknown');
});

test('parseUtterance: lean verb routes with one arg', () => {
  const r = parseUtterance('lean specs/m0/list-length.lean');
  assert.equal(r.kind, 'intent');
  if (r.kind === 'intent') {
    assert.equal(r.verb, 'lean');
    assert.deepEqual(r.args, ['specs/m0/list-length.lean']);
  }
});

test('parseUtterance: lean with no arg → intents_ambiguous', () => {
  const r = parseUtterance('lean');
  assert.equal(r.kind, 'refused');
  if (r.kind === 'refused') assert.equal(r.name, 'intents_ambiguous');
});

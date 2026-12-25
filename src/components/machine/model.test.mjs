// node --test src/components/machine/model.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTS, PART } from './parts.js';
import { FIXES, FIXABLE, choices } from './fixes.js';
import { simulate, verdict, firstDifference, WINDOWS } from './model.js';

const ids = PARTS.map((p) => p.id);
const whole = simulate();

test('the whole machine pays $48 once and stops', () => {
  assert.equal(whole.paid, 48);
  assert.equal(whole.records, 0);
  assert.equal(whole.ended, 'done');
  assert.deepEqual(whole.faults, []);
});

test('at 32K every single pull has its own visible effect', () => {
  const harmless = new Set(['cache']); // costs money, nothing breaks
  for (const id of ids) {
    const run = simulate({ pulled: [id] });
    const v = verdict(run, whole);
    assert.notEqual(v.tone, 'ok', id);
    if (harmless.has(id)) {
      assert.deepEqual(run.faults, [], id);
      assert.ok(run.cost > whole.cost * 1.15, `${id} ${run.cost} vs ${whole.cost}`);
    } else if (id !== 'trace') {
      assert.ok(run.faults.some((f) => f.part === id), id);
    }
  }
});

test('compaction is not needed when the window is large', () => {
  assert.deepEqual(simulate({ pulled: ['compaction'], windowK: 200 }).faults, []);
});

test('all 8,192 machines at every window size obey the physics', () => {
  for (const windowK of WINDOWS) {
    for (let m = 0; m < 2 ** ids.length; m++) {
      const pulled = ids.filter((_, i) => m & (1 << i));
      const tag = `${windowK}K ${pulled}`;
      const run = simulate({ pulled, windowK });
      let prev = null;
      for (const e of run.events) {
        assert.ok(e.used <= windowK * 1000, `${tag}: window overfull at ${e.title}`);
        assert.ok(e.ctx.every((c) => c.tok >= 0), tag);
        assert.ok(Number.isFinite(e.cost), tag);
        if (e.at !== 'evals') assert.equal(e.ctx.some((c) => c.kind === 'goal'), !e.goalLost, `${tag}: goal flag at ${e.title}`);
        if (prev) {
          assert.ok(e.cost >= prev.cost && e.calls >= prev.calls && e.paid >= prev.paid, tag);
        }
        prev = e;
      }
      // Every fault blames a part that is really missing.
      for (const f of run.faults) assert.ok(pulled.includes(f.part), `${tag}: blamed ${f.part}`);
      assert.equal(run.ended === 'cut', pulled.includes('stop'), tag);
      if (!pulled.includes('gate')) assert.equal(run.records, 0, tag);
      assert.ok(verdict(run, whole).title);
      assert.ok(firstDifference(run, whole) >= 0);
    }
  }
});

test('copy exists for every part', () => {
  for (const id of ids) for (const f of ['name', 'aka', 'what', 'gone', 'ask', 'link']) assert.ok(PART[id][f], `${id}.${f}`);
});

test('every failure can be fixed, and only one choice survives all three jobs', () => {
  assert.deepEqual([...FIXABLE].sort(), ids.filter((id) => id !== 'trace').sort());
  for (const id of FIXABLE) {
    const list = choices(id);
    assert.equal(list.length, 3, id);
    assert.equal(FIXES[id].jobs.length, 3, id);
    for (const c of list) assert.equal(c.holds.length, 3, id);
    assert.deepEqual(list.filter((c) => c.holds.every(Boolean)).map((c) => c.right), [true], id);
  }
  assert.equal(new Set(FIXABLE.map((id) => choices(id).findIndex((c) => c.right))).size, 3);
});

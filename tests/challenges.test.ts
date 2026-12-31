import assert from 'node:assert/strict';
import { test } from 'node:test';
import { challenges as c } from '../src/data/challenges.ts';
import { islands } from '../src/data/islands.ts';

test('every island has a challenge with an instruction and a rule', () => {
  for (const { id } of islands) assert.ok(c[id].prompt && c[id].hint && c[id].why, id);
});

test('every challenge can be solved', () => {
  assert.ok(c.thunder.plain[c.thunder.answer] !== c.thunder.written[c.thunder.answer]);
  assert.equal(c.dojo.words.filter((w) => w.kind === c.dojo.answer).length, 3);
  c.factory.answer.forEach((text, slot) => assert.ok(c.factory.pieces.some((p) => p.text === text && p.slot === slot), text));
  for (const dial of c.clock.dials) assert.ok(dial.options[dial.answer] && dial.answer !== dial.start, dial.name);
  assert.ok(c.bridge.answer > 0 && c.bridge.answer < c.bridge.words.length);
  assert.ok(c.harbor.options.includes(c.harbor.answer));
  assert.ok(c.lighthouse.sentences[c.lighthouse.answer]);
  assert.ok(c.customs.options.includes(c.customs.answer));
  assert.deepEqual([...c.theater.answer].sort(), c.theater.right.map((_, i) => i));
});

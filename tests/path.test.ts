import assert from 'node:assert/strict';
import { test } from 'node:test';
import { easeInOut, inkLevel, sideOf, stopPosition, voyageAt } from '../src/scripts/world/path.ts';

const tops = [0, 1000, 3000]; // three stops; the viewport is 500 tall
const at = (y: number) => voyageAt(y, 500, tops, 5000);

test('the voyage rests on a stop while its section fills the screen', () => {
  assert.deepEqual(at(0), { stop: 0, travel: 0, hold: 0 });
  assert.equal(at(250).hold, 0.5);
  assert.deepEqual(at(1000), { stop: 1, travel: 0, hold: 0 });
});

test('the voyage travels only while the next section slides in', () => {
  assert.deepEqual(at(500), { stop: 0, travel: 0, hold: 1 });
  assert.equal(at(750).travel, 0.5);
  assert.equal(at(750).stop, 0);
});

test('the voyage never leaves its ends', () => {
  assert.deepEqual(at(-80), { stop: 0, travel: 0, hold: 0 });
  assert.deepEqual(at(9000), { stop: 2, travel: 0, hold: 1 });
});

test('the camera easing keeps both ends still', () => {
  assert.equal(easeInOut(0), 0);
  assert.equal(easeInOut(0.5), 0.5);
  assert.equal(easeInOut(1), 1);
});

test('islands never overlap: every hop is longer than an island', () => {
  for (let i = 1; i < 11; i++) {
    const [a, b] = [stopPosition(i - 1), stopPosition(i)];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 8);
  }
});

test('the ink floods the islands one after another, near ones last', () => {
  assert.equal(inkLevel(1, 0), 0);
  assert.equal(inkLevel(1, 1), 1);
  assert.equal(inkLevel(10, 1), 1);
  assert.ok(inkLevel(10, 0.5) > inkLevel(1, 0.5));
});

test('the next island always shows up on the side away from the text', () => {
  for (let i = 0; i < 10; i++) {
    const awayFromText = sideOf(i);
    assert.ok((stopPosition(i + 1).x - stopPosition(i).x) * awayFromText > 1, `island ${i}`);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, searchToolbox, searchPillow, seatFuse, pressKey,
  tickDial, stopDial, turnHatch, tickOxygen, hint, grade, locksOpen,
  KEYPAD_CODE,
} from '../game/src/model.js';

test('the full escape chain works in order', () => {
  const s = createState();
  searchToolbox(s);
  assert.ok(s.inventory.includes('fuse'));
  seatFuse(s);
  assert.equal(s.locks.fuse, true);
  searchPillow(s);
  assert.ok(s.inventory.includes('crank'));
  for (const d of KEYPAD_CODE) pressKey(s, d);
  assert.equal(s.locks.keypad, true);
  for (let i = 0; i < 3; i += 1) {
    s.dialNeedle = 0;
    stopDial(s);
  }
  assert.equal(s.locks.dial, true);
  assert.equal(locksOpen(s), 3);
  for (let i = 0; i < 9; i += 1) turnHatch(s);
  assert.equal(s.phase, 'escaped');
  assert.ok(grade(s));
});

test('locks refuse to open out of order', () => {
  const s = createState();
  pressKey(s, '8');
  assert.equal(s.keypadEntry, '');
  stopDial(s);
  assert.equal(s.dialStops, 0);
  turnHatch(s);
  assert.equal(s.hatchTurns, 0);
  seatFuse(s);
  assert.equal(s.locks.fuse, false);
});

test('a wrong code is rejected and counted', () => {
  const s = createState();
  searchToolbox(s);
  seatFuse(s);
  for (const d of '1234') pressKey(s, d);
  assert.equal(s.locks.keypad, false);
  assert.equal(s.keypadAttempts, 1);
  assert.equal(s.keypadEntry, '');
});

test('the dial needle sweeps and bounces inside its range', () => {
  const s = createState();
  searchToolbox(s);
  seatFuse(s);
  for (const d of KEYPAD_CODE) pressKey(s, d);
  for (let i = 0; i < 400; i += 1) {
    tickDial(s, 0.05);
    assert.ok(s.dialNeedle >= -100 && s.dialNeedle <= 100);
  }
});

test('stopping outside the green does not count', () => {
  const s = createState();
  searchToolbox(s);
  seatFuse(s);
  for (const d of KEYPAD_CODE) pressKey(s, d);
  s.dialNeedle = 95;
  stopDial(s);
  assert.equal(s.dialStops, 0);
});

test('oxygen runs out and ends the dive', () => {
  const s = createState();
  tickOxygen(s, 601);
  assert.equal(s.phase, 'out-of-air');
  assert.equal(grade(s), null);
});

test('hints point at the next real step', () => {
  const s = createState();
  hint(s);
  assert.match(s.message, /toolbox/);
  searchToolbox(s);
  hint(s);
  assert.match(s.message, /fuse box/);
  seatFuse(s);
  searchPillow(s);
  hint(s);
  assert.match(s.message, /812/);
});

test('searching twice does not duplicate items', () => {
  const s = createState();
  searchToolbox(s);
  searchToolbox(s);
  searchPillow(s);
  searchPillow(s);
  assert.deepEqual([...s.inventory].sort(), ['crank', 'fuse', 'logbook']);
});

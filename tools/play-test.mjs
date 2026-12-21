// Headless play-test: solves the whole room through state.js the way a
// player would (hotspots, wheels, dial, keypad), checks the wrong tries and
// the hint gate, and fails loudly if the chain ever breaks.
//
//   node tools/play-test.mjs

import assert from 'node:assert/strict';
import { askHint, clickButton, clickHotspot, clickMoth, createState, hintReady, locksOpen, scoreOf, typeKey } from '../game/src/state.js';

const s = createState();
clickButton(s, 'begin');

// Hint is gated until the room stalls.
askHint(s);
assert.equal(s.hintsUsed, 0, 'hint before stalling');
s.elapsed = 30;
assert.equal(hintReady(s), true);
askHint(s);
assert.equal(s.hintsUsed, 1);

// Wrong drawer code rattles; the stopped hour 7:04 opens it.
clickHotspot(s, 'drawer');
s.drawerDigits = [1, 2, 3];
clickButton(s, 'drawer-try');
assert.equal(s.drawerOpen, false);
typeKey(s, '7');
typeKey(s, '0');
typeKey(s, '4');
assert.deepEqual(s.drawerDigits, [7, 0, 4]);
clickButton(s, 'drawer-try');
assert.equal(s.drawerOpen, true);
assert.deepEqual(s.inventory, ['key', 'note1']);
clickButton(s, 'close');

// The painting needs the key; behind it, the safe dial takes the star
// tally 3-1-4 and rejects a wrong sequence first.
clickHotspot(s, 'painting');
assert.equal(s.paintingOpen, true);
assert.equal(s.panel, 'safe');
for (const n of [1, 1, 1]) { s.safeDial = n; clickButton(s, 'dial-set'); }
assert.equal(s.safeOpen, false);
assert.deepEqual(s.safeSeq, []);
for (const n of [3, 1, 4]) { s.safeDial = n; clickButton(s, 'dial-set'); }
assert.equal(s.safeOpen, true);
assert.deepEqual(s.inventory, ['key', 'note1', 'crank', 'note2']);
clickButton(s, 'close');

// Wind the clock, then the keypad takes the waking hour as four digits.
clickHotspot(s, 'clock');
assert.equal(s.clockWound, true);
clickHotspot(s, 'keypad');
for (const k of ['9', '2', '6']) clickButton(s, `pad:${k}`);
clickButton(s, 'pad-enter');
assert.equal(s.doorOpen, false, 'three digits must not open the door');
for (const k of ['0', '9', '2', '6']) typeKey(s, k);
typeKey(s, 'Enter');
assert.equal(s.doorOpen, true);
assert.equal(locksOpen(s), 3);

// Moths and score.
clickMoth(s, 'moth-shelf');
clickMoth(s, 'moth-fern');
clickMoth(s, 'moth-rug');
assert.equal(s.moths.length, 3);
console.log(`play-test ok: escaped, score ${scoreOf(s)}, hints ${s.hintsUsed}, wrong ${s.wrong}`);

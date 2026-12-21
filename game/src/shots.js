// Staged screenshot poses: real states of the game's own logic, reached by
// playing the chain, frozen at fixed times so renders are byte-identical.
// The cover shows the whole room mid-escape: all three locks, the star clue,
// the stopped clock and a full inventory in one frame.

import { clickButton, clickHotspot, clickMoth, createState } from './state.js';

function solvedDrawer() {
  const s = createState();
  s.panel = null;
  s.elapsed = 96;
  clickHotspot(s, 'drawer');
  s.drawerDigits = [7, 0, 4];
  clickButton(s, 'drawer-try');
  s.panel = null;
  return s;
}

function solvedSafe() {
  const s = solvedDrawer();
  s.elapsed = 214;
  clickHotspot(s, 'painting');
  for (const n of [3, 1, 4]) {
    s.safeDial = n;
    clickButton(s, 'dial-set');
  }
  s.panel = null;
  return s;
}

export const SHOTS = [
  {
    name: '1-room-three-locks.png',
    time: 3.2,
    make() {
      const s = solvedSafe();
      clickMoth(s, 'moth-shelf');
      s.message = 'The safe sighs open: a WINDING CRANK and another note. The clock is next.';
      s.hover = 'keypad';
      return s;
    },
  },
  {
    name: '2-safe-dial-stars.png',
    time: 5.1,
    make() {
      const s = solvedDrawer();
      s.elapsed = 168;
      clickHotspot(s, 'painting');
      s.safeDial = 3;
      clickButton(s, 'dial-set');
      s.safeDial = 1;
      clickButton(s, 'dial-set');
      s.safeDial = 4;
      s.message = 'Set: 3 - 1 - ... The window panes hold the tally.';
      return s;
    },
  },
  {
    name: '3-keypad-clock-woke.png',
    time: 7.7,
    make() {
      const s = solvedSafe();
      s.elapsed = 246;
      clickHotspot(s, 'clock');
      clickHotspot(s, 'keypad');
      for (const k of ['0', '9', '2']) clickButton(s, `pad:${k}`);
      s.message = 'One digit left. The waking hour, exactly as the clock shows it.';
      return s;
    },
  },
  {
    name: '4-escaped-moonlight.png',
    time: 9.4,
    make() {
      const s = solvedSafe();
      s.elapsed = 268;
      clickMoth(s, 'moth-shelf');
      clickMoth(s, 'moth-fern');
      clickMoth(s, 'moth-rug');
      clickHotspot(s, 'clock');
      clickHotspot(s, 'keypad');
      for (const k of ['0', '9', '2', '6']) clickButton(s, `pad:${k}`);
      clickButton(s, 'pad-enter');
      return s;
    },
  },
];

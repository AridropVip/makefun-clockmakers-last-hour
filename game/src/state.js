// Puzzle state and rules for The Clockmaker's Last Hour: one locked study,
// three locks that answer each other. Pure logic, no drawing and no clock of
// its own (the shell feeds elapsed seconds in), so tools/play-test.mjs can
// solve the whole room headlessly.
//
// The chain, in order:
//   1. The wall clock stopped at 7:04. The desk drawer's three wheels take
//      704. Inside: a brass key and a note about the safe and the stars.
//   2. The brass key unlocks the moon painting; behind it a wall safe with a
//      rotary dial. The window's three panes hold 3, 1 and 4 stars, left to
//      right, so the dial sequence is 3-1-4. Inside: a winding crank and a
//      note about the door.
//   3. The crank winds the clock, which wakes at 9:26. The door keypad takes
//      the hour the clock woke to, four digits: 0926. Out into the moonlight.
// Three brass moths hide in the room as an optional score chase.

export const W = 1280;
export const H = 480;

export const ITEMS = {
  key: { name: 'BRASS KEY', blurb: 'A small brass key, warm from the drawer.' },
  note1: { name: 'TORN NOTE', blurb: 'The safe hides behind the moon painting. Its dial turns to the stars, pane by pane, left to right.' },
  crank: { name: 'WINDING CRANK', blurb: 'A clock-winding crank with a square socket.' },
  note2: { name: 'SAFE NOTE', blurb: 'Wind the clock. The door takes the hour the clock wakes to, four digits, as the keypad likes them.' },
};

// Clickable room features. Rects match render.js's painting of the room.
export const HOTSPOTS = [
  { id: 'bookshelf', label: 'BOOKSHELF', x: 34, y: 92, w: 178, h: 286 },
  { id: 'window', label: 'WINDOW - COUNT THE STARS', x: 252, y: 66, w: 182, h: 238 },
  { id: 'clock', label: 'STOPPED CLOCK', x: 468, y: 64, w: 118, h: 272 },
  { id: 'painting', label: 'MOON PAINTING', x: 614, y: 84, w: 152, h: 168 },
  { id: 'drawer', label: 'LOCK 1 - DESK DRAWER', x: 606, y: 282, w: 232, h: 100 },
  { id: 'plant', label: 'FERN', x: 862, y: 238, w: 104, h: 144 },
  { id: 'cat', label: 'SLEEPING CAT', x: 470, y: 356, w: 150, h: 44 },
  { id: 'keypad', label: 'LOCK 3 - DOOR KEYPAD', x: 1188, y: 176, w: 62, h: 108 },
  { id: 'door', label: 'LOCKED DOOR', x: 1006, y: 66, w: 172, h: 322 },
];

// Optional collectibles, checked before the hotspot beneath them.
export const MOTHS = [
  { id: 'moth-shelf', x: 188, y: 84, w: 30, h: 26 },
  { id: 'moth-fern', x: 936, y: 252, w: 30, h: 26 },
  { id: 'moth-rug', x: 646, y: 368, w: 30, h: 24 },
];

const HINTS = [
  'The clock stopped at a particular hour. Three wheels, three digits.',
  'The drawer wants the stopped hour with no colon: 7, then 0, then 4.',
  'Use the brass key on the moon painting. Something is behind it.',
  'Count the stars in each window pane, left to right. Turn the safe dial to each count and press SET.',
  'The panes hold three, one and four stars. The dial sequence is 3-1-4.',
  'The crank fits the clock. Wind it and read the hour it wakes to.',
  'The clock woke at 9:26. The keypad wants four digits, so lead with a zero.',
];

export function createState() {
  return {
    panel: 'start',
    elapsed: 0,
    stageAt: 0,
    wrong: 0,
    hintsUsed: 0,
    hintLevel: 0,
    inventory: [],
    selected: null,
    drawerDigits: [0, 0, 0],
    drawerOpen: false,
    paintingOpen: false,
    safeSeq: [],
    safeDial: 0,
    safeOpen: false,
    clockWound: false,
    keypadEntry: '',
    doorOpen: false,
    moths: [],
    message: 'Locked in the clockmaker\'s study. The door keypad blinks red.',
    sound: null,
    shake: 0,
    focus: -1,
    hover: null,
    muted: false,
    finishedAt: null,
  };
}

// Which lock the player is working on, 0..6 for hints and the objective line.
export function stageOf(s) {
  if (s.doorOpen) return 6;
  if (s.clockWound) return 6;
  if (s.safeOpen) return 5;
  if (s.paintingOpen) return 3;
  if (s.drawerOpen) return 2;
  return 0;
}

export function objectiveOf(s) {
  if (s.doorOpen) return 'YOU ARE OUT. THE MOON KEEPS THE REST.';
  if (s.clockWound) return 'THE CLOCK WOKE AT 9:26. THE DOOR KEYPAD IS WAITING.';
  if (s.safeOpen) return 'WIND THE CLOCK WITH THE CRANK.';
  if (s.paintingOpen) return 'TURN THE SAFE DIAL TO THE STARS, PANE BY PANE.';
  if (s.drawerOpen) return 'THE BRASS KEY FITS SOMETHING FRAMED.';
  return 'OPEN THE DESK DRAWER. THE ROOM IS ALREADY TELLING YOU HOW.';
}

export function locksOpen(s) {
  return (s.drawerOpen ? 1 : 0) + (s.safeOpen ? 1 : 0) + (s.doorOpen ? 1 : 0);
}

export function scoreOf(s) {
  const t = s.finishedAt ?? s.elapsed;
  return Math.max(50, 1200 - Math.floor(t) * 2 - s.hintsUsed * 75 - s.wrong * 25 + s.moths.length * 150);
}

export function rankOf(s) {
  const score = scoreOf(s);
  if (score >= 1100) return 'S - MASTER CLOCKMAKER';
  if (score >= 900) return 'A - SURE HANDS';
  if (score >= 650) return 'B - OUT BEFORE DAWN';
  return 'C - THE CAT SAW EVERYTHING';
}

function say(s, message, sound = 'click') {
  s.message = message;
  s.sound = sound;
}

function give(s, item) {
  if (!s.inventory.includes(item)) s.inventory.push(item);
}

function wrongTry(s, message) {
  s.wrong += 1;
  s.shake = 1;
  say(s, message, 'buzz');
}

// A hint only once the room has stalled: 25 seconds on this stage, or three
// wrong tries. Each further hint on the same stage is more explicit.
export function hintReady(s) {
  return s.elapsed - s.stageAt >= 25 || s.wrong >= 3;
}

export function askHint(s) {
  if (!hintReady(s)) {
    say(s, 'The room has not stalled yet. Look again - a hint unlocks after 25 seconds or three wrong tries.', 'click');
    return;
  }
  const idx = Math.min(stageOf(s) + (s.hintLevel > 0 ? 1 : 0), HINTS.length - 1);
  s.hintsUsed += 1;
  s.hintLevel += 1;
  say(s, `HINT: ${HINTS[idx]}`, 'chime');
}

function advanceStage(s) {
  s.stageAt = s.elapsed;
  s.hintLevel = 0;
  s.wrong = 0;
}

export function clickMoth(s, id) {
  if (s.moths.includes(id)) return false;
  s.moths.push(id);
  say(s, `A brass moth, hidden in plain sight. ${s.moths.length} of 3 found (+150).`, 'chime');
  return true;
}

export function clickHotspot(s, id) {
  if (s.doorOpen) return;
  const using = s.selected;
  switch (id) {
    case 'bookshelf':
      s.panel = 'book';
      say(s, 'You pull down the clockmaker\'s notebook.', 'page');
      break;
    case 'window':
      say(s, 'Three panes. Count the bright stars in each, left to right: the moon keeps the tally.', 'click');
      break;
    case 'clock':
      if (s.clockWound) say(s, 'The clock ticks again, steady at 9:26, as if it only ever slept.', 'tick');
      else if (s.inventory.includes('crank') && (using === 'crank' || using === null)) {
        s.clockWound = true;
        s.selected = null;
        advanceStage(s);
        say(s, 'The crank turns, gears sigh, and the clock wakes at 9:26. Somewhere, a lock listens.', 'chime');
      } else say(s, 'A tall clock, stopped at 7:04. Its winding socket is square and empty.', 'click');
      break;
    case 'painting':
      if (s.paintingOpen) {
        s.panel = 'safe';
        say(s, s.safeOpen ? 'The safe stands open and empty.' : 'The wall safe. A rotary dial, three numbers to set.', 'clunk');
      } else if (s.inventory.includes('key') && (using === 'key' || using === null)) {
        s.paintingOpen = true;
        s.selected = null;
        advanceStage(s);
        s.panel = 'safe';
        say(s, 'The brass key turns in the frame. The painting swings out: a wall safe, dial gleaming.', 'clunk');
      } else say(s, 'A painting of the moon over rooftops. The frame is locked shut - a keyhole hides in the gilt.', 'click');
      break;
    case 'drawer':
      if (s.drawerOpen) say(s, 'The drawer hangs open. Nothing left but dust and a smell of cedar.', 'click');
      else {
        s.panel = 'drawer';
        say(s, 'Three brass wheels on the desk drawer. Each turns 0 to 9.', 'clunk');
      }
      break;
    case 'plant':
      say(s, 'A fern, thriving on neglect. Something brass glints in the fronds, maybe.', 'click');
      break;
    case 'cat':
      say(s, 'The cat opens one eye, judges your lock-picking, and goes back to sleep.', 'meow');
      break;
    case 'keypad':
    case 'door':
      if (s.doorOpen) return;
      s.panel = 'keypad';
      say(s, 'The door keypad wants four digits. It blinks, patient as a metronome.', 'beep');
      break;
    default:
      break;
  }
}

// Buttons the shell can click: HUD, inventory slots and the open panel.
// render.js draws exactly these rects, so what you see is what you click.
export function buttonsFor(s) {
  const b = [
    { id: 'hint', label: 'HINT', x: 1052, y: 7, w: 64, h: 26 },
    { id: 'help', label: '?', x: 1124, y: 7, w: 34, h: 26 },
    { id: 'sound', label: s.muted ? 'MUTE' : 'SOUND', x: 1166, y: 7, w: 70, h: 26 },
  ];
  s.inventory.forEach((item, i) => {
    b.push({ id: `item:${item}`, label: ITEMS[item].name, x: 150 + i * 118, y: 420, w: 110, h: 48 });
  });
  if (s.panel === 'start') b.push({ id: 'begin', label: 'BEGIN - CLICK THE ROOM', x: 440, y: 356, w: 400, h: 44 });
  if (s.panel === 'ending') b.push({ id: 'again', label: 'PLAY AGAIN', x: 490, y: 366, w: 300, h: 44 });
  if (['book', 'note1', 'note2', 'help'].includes(s.panel)) {
    b.push({ id: 'close', label: 'CLOSE', x: 540, y: 372, w: 200, h: 38 });
  }
  if (s.panel === 'drawer') {
    for (let i = 0; i < 3; i++) {
      b.push({ id: `wheel-up:${i}`, label: '+', x: 468 + i * 128, y: 196, w: 84, h: 40 });
      b.push({ id: `wheel-down:${i}`, label: '-', x: 468 + i * 128, y: 292, w: 84, h: 40 });
    }
    b.push({ id: 'drawer-try', label: 'PULL THE DRAWER', x: 470, y: 352, w: 340, h: 42 });
    b.push({ id: 'close', label: 'STEP BACK', x: 830, y: 352, w: 180, h: 42 });
  }
  if (s.panel === 'safe') {
    b.push({ id: 'dial-left', label: '<', x: 408, y: 252, w: 64, h: 56 });
    b.push({ id: 'dial-right', label: '>', x: 808, y: 252, w: 64, h: 56 });
    b.push({ id: 'dial-set', label: 'SET NUMBER', x: 520, y: 352, w: 240, h: 42 });
    b.push({ id: 'dial-clear', label: 'CLEAR', x: 780, y: 352, w: 130, h: 42 });
    b.push({ id: 'close', label: 'STEP BACK', x: 370, y: 352, w: 130, h: 42 });
  }
  if (s.panel === 'keypad') {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '<'];
    keys.forEach((k, i) => {
      b.push({ id: `pad:${k}`, label: k, x: 520 + (i % 3) * 88, y: 196 + Math.floor(i / 3) * 52, w: 76, h: 44 });
    });
    b.push({ id: 'pad-enter', label: 'ENTER', x: 520, y: 408 - 52, w: 164, h: 42 });
    b.push({ id: 'close', label: 'STEP BACK', x: 696, y: 356, w: 164, h: 42 });
  }
  return b;
}

export function clickButton(s, id) {
  if (id === 'hint') return askHint(s);
  if (id === 'help') { s.panel = 'help'; return say(s, 'How to play.', 'page'); }
  if (id === 'sound') { s.muted = !s.muted; return say(s, s.muted ? 'Sound off.' : 'Sound on.', 'click'); }
  if (id === 'begin') { s.panel = null; s.stageAt = s.elapsed; return say(s, 'Locked in the clockmaker\'s study. Click the room. Start with the clock, perhaps.', 'clunk'); }
  if (id === 'close') { s.panel = null; return say(s, objectiveOf(s), 'click'); }
  if (id.startsWith('item:')) {
    const item = id.slice(5);
    if (item === 'note1' || item === 'note2') { s.panel = item; return say(s, 'You read the note again.', 'page'); }
    s.selected = s.selected === item ? null : item;
    return say(s, s.selected ? `${ITEMS[item].name} in hand. Click where it belongs.` : `${ITEMS[item].name} put away.`, 'click');
  }
  if (id.startsWith('wheel-up:') || id.startsWith('wheel-down:')) {
    const i = Number(id.split(':')[1]);
    const d = id.startsWith('wheel-up') ? 1 : 9;
    s.drawerDigits[i] = (s.drawerDigits[i] + d) % 10;
    return say(s, `The wheels read ${s.drawerDigits.join('')}.`, 'tick');
  }
  if (id === 'drawer-try') {
    if (s.drawerDigits.join('') === '704') {
      s.drawerOpen = true;
      give(s, 'key');
      give(s, 'note1');
      s.panel = 'note1';
      advanceStage(s);
      return say(s, '704. The drawer slides open: a BRASS KEY and a TORN NOTE.', 'unlock');
    }
    return wrongTry(s, 'The drawer rattles and holds. Those wheels are wrong.');
  }
  if (id === 'dial-left' || id === 'dial-right') {
    s.safeDial = (s.safeDial + (id === 'dial-right' ? 1 : 9)) % 10;
    return say(s, `The dial clicks to ${s.safeDial}.`, 'tick');
  }
  if (id === 'dial-set') {
    if (s.safeOpen) return say(s, 'The safe is already open.', 'click');
    s.safeSeq.push(s.safeDial);
    if (s.safeSeq.length < 3) return say(s, `Set: ${s.safeSeq.join(' - ')} - ... Turn to the next number.`, 'clunk');
    if (s.safeSeq.join('') === '314') {
      s.safeOpen = true;
      give(s, 'crank');
      give(s, 'note2');
      s.panel = 'note2';
      advanceStage(s);
      return say(s, '3-1-4. The safe sighs open: a WINDING CRANK and another note.', 'unlock');
    }
    s.safeSeq = [];
    return wrongTry(s, 'The dial spins free and resets. That was not the star tally.');
  }
  if (id === 'dial-clear') { s.safeSeq = []; return say(s, 'Sequence cleared.', 'click'); }
  if (id.startsWith('pad:')) {
    const k = id.slice(4);
    if (k === 'C') s.keypadEntry = '';
    else if (k === '<') s.keypadEntry = s.keypadEntry.slice(0, -1);
    else if (s.keypadEntry.length < 4) s.keypadEntry += k;
    return say(s, `Keypad: ${s.keypadEntry.padEnd(4, '-')}`, 'beep');
  }
  if (id === 'pad-enter') {
    if (s.keypadEntry === '0926') {
      s.doorOpen = true;
      s.finishedAt = s.elapsed;
      s.panel = 'ending';
      return say(s, '0926. The bolt draws back. Moonlight, rooftops, freedom.', 'fanfare');
    }
    s.keypadEntry = '';
    return wrongTry(s, 'A flat buzz. The door keeps its secret.');
  }
  return undefined;
}

// Keyboard entry into the open panel: digits, backspace, enter, escape.
export function typeKey(s, key) {
  if (key === 'Escape' && s.panel && s.panel !== 'start' && s.panel !== 'ending') {
    s.panel = null;
    return true;
  }
  if (/^[0-9]$/.test(key)) {
    if (s.panel === 'keypad') { clickButton(s, `pad:${key}`); return true; }
    if (s.panel === 'safe') { s.safeDial = Number(key); clickButton(s, 'dial-set'); return true; }
    if (s.panel === 'drawer') {
      s.drawerDigits = [s.drawerDigits[1], s.drawerDigits[2], Number(key)];
      say(s, `The wheels read ${s.drawerDigits.join('')} (typed).`, 'tick');
      return true;
    }
  }
  if (key === 'Enter') {
    if (s.panel === 'drawer') { clickButton(s, 'drawer-try'); return true; }
    if (s.panel === 'keypad') { clickButton(s, 'pad-enter'); return true; }
    if (s.panel === 'safe') { clickButton(s, 'dial-set'); return true; }
    if (s.panel === 'start') { clickButton(s, 'begin'); return true; }
  }
  if (key === 'Backspace' && s.panel === 'keypad') { clickButton(s, 'pad:<'); return true; }
  return false;
}

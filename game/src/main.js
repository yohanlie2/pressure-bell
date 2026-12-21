// Pressure Bell main loop: input, overlays, oxygen, and screenshot staging.
// Click the room itself; every lock is operated by hand, never by a solve button.

import {
  createState, searchToolbox, searchPillow, seatFuse, pressKey,
  tickDial, stopDial, turnHatch, tickOxygen, hint,
} from './model.js';
import { draw, LAYOUT, W, H } from './render.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

let state = createState();
const ui = { overlay: null, muted: false };
let alarmPlayed = false;

function reset() {
  state = createState();
  ui.overlay = null;
  alarmPlayed = false;
}

function inside(x, y, box) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}
function near(x, y, cx, cy, r) {
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function act(action, sound) {
  const before = state.message;
  action(state);
  if (sound && state.message !== before) sound();
}

function onClick(x, y) {
  ensureAudio();
  if (state.phase !== 'playing') { reset(); sfx.click(); return; }
  if (inside(x, y, LAYOUT.hintBtn)) { act(hint, sfx.click); return; }
  if (inside(x, y, LAYOUT.muteBtn)) { ui.muted = toggleMute(); return; }

  if (ui.overlay === 'keypad') {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✕'];
    keys.forEach((key, i) => {
      const kx = 514 + (i % 3) * 88;
      const ky = 290 + Math.floor(i / 3) * 66;
      if (inside(x, y, { x: kx, y: ky, w: 76, h: 54 })) {
        if (key === '✕') { ui.overlay = null; sfx.click(); return; }
        const wasOpen = state.locks.keypad;
        pressKey(state, key);
        if (state.locks.keypad && !wasOpen) { sfx.bolt(); ui.overlay = null; }
        else if (state.keypadEntry === '' && key !== 'C') sfx.keyBad();
        else sfx.key();
      }
    });
    return;
  }
  if (ui.overlay === 'dial') {
    if (near(x, y, 640, 330, 220)) {
      const stops = state.dialStops;
      stopDial(state);
      if (state.dialStops > stops) sfx.dialGood(); else sfx.dialBad();
      if (state.locks.dial) ui.overlay = null;
    } else {
      ui.overlay = null;
      sfx.click();
    }
    return;
  }

  if (inside(x, y, LAYOUT.toolbox)) {
    const had = state.searched.toolbox;
    act(searchToolbox, had ? sfx.click : sfx.pickup);
    return;
  }
  if (inside(x, y, LAYOUT.bunk)) {
    const had = state.searched.pillow;
    act(searchPillow, had ? sfx.click : sfx.pickup);
    return;
  }
  if (inside(x, y, LAYOUT.chart)) {
    state.message = 'The chart: contours tightening to a red circle — 812, where she rests. “Depth first, keeper. Then her number.”';
    sfx.search();
    return;
  }
  if (inside(x, y, LAYOUT.fuseBox)) {
    const was = state.locks.fuse;
    seatFuse(state);
    if (state.locks.fuse && !was) sfx.fuse(); else sfx.click();
    return;
  }
  if (inside(x, y, LAYOUT.keypad)) {
    if (state.locks.fuse && !state.locks.keypad) { ui.overlay = 'keypad'; sfx.click(); }
    else act((s) => pressKey(s, '1'), sfx.click);
    return;
  }
  if (near(x, y, LAYOUT.dial.cx, LAYOUT.dial.cy, LAYOUT.dial.r + 14)) {
    if (state.locks.keypad && !state.locks.dial) { ui.overlay = 'dial'; sfx.click(); }
    else act(stopDial, sfx.click);
    return;
  }
  if (near(x, y, LAYOUT.wheel.cx, LAYOUT.wheel.cy, LAYOUT.wheel.r + 22) || inside(x, y, LAYOUT.hatch)) {
    const phase = state.phase;
    turnHatch(state);
    if (state.phase === 'escaped' && phase !== 'escaped') sfx.escape();
    else sfx.crank();
    return;
  }
  if (near(x, y, LAYOUT.porthole.cx, LAYOUT.porthole.cy, LAYOUT.porthole.r)) {
    state.message = 'Through the glass: black water, marine snow, and something with a lantern of its own, watching.';
    sfx.search();
    return;
  }
  if (inside(x, y, LAYOUT.radio)) {
    state.message = state.locks.fuse
      ? 'The wireless crackles: “…bell seven, we have your cable. Hold on, hold on…”'
      : 'Dead static. The wireless needs the fuse box alive.';
    sfx.click();
  }
}

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * W;
  const y = ((event.clientY - rect.top) / rect.height) * H;
  onClick(x, y);
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'r' || key === 'R') { ensureAudio(); reset(); sfx.click(); return; }
  if (key === 'm' || key === 'M') { ensureAudio(); ui.muted = toggleMute(); return; }
  if (state.phase !== 'playing') return;
  ensureAudio();
  if (key === 'h' || key === 'H') { act(hint, sfx.click); return; }
  if (key === 'Escape') { ui.overlay = null; return; }
  if (ui.overlay === 'keypad' && /^[0-9]$/.test(key)) {
    const wasOpen = state.locks.keypad;
    pressKey(state, key);
    if (state.locks.keypad && !wasOpen) { sfx.bolt(); ui.overlay = null; }
    else if (state.keypadEntry === '') sfx.keyBad();
    else sfx.key();
    return;
  }
  if (key === ' ' || key === 'Enter') {
    event.preventDefault();
    if (ui.overlay === 'dial') {
      const stops = state.dialStops;
      stopDial(state);
      if (state.dialStops > stops) sfx.dialGood(); else sfx.dialBad();
      if (state.locks.dial) ui.overlay = null;
    } else if (state.locks.dial) {
      const phase = state.phase;
      turnHatch(state);
      if (state.phase === 'escaped' && phase !== 'escaped') sfx.escape(); else sfx.crank();
    }
  }
});

// Screenshot staging: ?shot=cover|keypad|dial|win renders a fixed mid-game
// moment of the real game, so the dossier shots are true renders.
function stageShot(name) {
  reset();
  searchToolbox(state);
  searchPillow(state);
  seatFuse(state);
  state.oxygen = 438;
  if (name === 'cover') {
    pressKey(state, '8'); pressKey(state, '1'); pressKey(state, '2'); pressKey(state, '7');
    state.dialNeedle = 34;
    state.message = 'Two locks open. The pressure needle swings — stop it in the green, three times.';
    state.objective = 'LOCK 3: equalise the pressure. Click the dial, stop the needle in the green.';
  } else if (name === 'keypad') {
    state.keypadEntry = '812';
    ui.overlay = 'keypad';
    state.message = 'The chart says 812. The hull says No. 7. Depth, then her number.';
    state.objective = 'LOCK 2: enter the four-digit code the room spells out.';
  } else if (name === 'dial') {
    pressKey(state, '8'); pressKey(state, '1'); pressKey(state, '2'); pressKey(state, '7');
    state.dialStops = 1;
    state.dialNeedle = 9;
    ui.overlay = 'dial';
    state.message = 'In the green once. The band narrows — twice more.';
    state.objective = 'LOCK 3: stop the needle in the green, three times.';
  } else if (name === 'win') {
    pressKey(state, '8'); pressKey(state, '1'); pressKey(state, '2'); pressKey(state, '7');
    state.dialStops = 3;
    state.locks.dial = true;
    state.crankFitted = true;
    state.hatchTurns = 8;
    state.phase = 'escaped';
    state.oxygen = 402;
    state.message = 'The hatch swings wide and the bell begins her slow rise toward the light.';
    state.objective = 'You escaped the Pressure Bell.';
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  document.body.classList.add('shot');
  stageShot(shot);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    tickDial(state, dt);
    tickOxygen(state, dt);
    if (state.oxygen < 90 && state.phase === 'playing' && !alarmPlayed) {
      alarmPlayed = true;
      sfx.alarm();
    }
  }
  draw(ctx, state, ui, shot ? 12.4 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

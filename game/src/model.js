// Pressure Bell puzzle model: pure state and rules, no DOM, no canvas.
// The cabin has three locks in a fixed chain:
//   1. FUSE    - find a spare fuse in the toolbox, seat it in the fuse box
//   2. KEYPAD  - power restored, enter the code the room itself spells out:
//                the chart's last sounding (812) followed by the hull number (7)
//   3. DIAL    - equalise pressure: stop the swinging needle inside the
//                green band three times, the band narrowing each time
// Then fit the crank handle (under the bunk pillow) and wind the hatch open
// before the oxygen runs out.

export const KEYPAD_CODE = '8127';
export const OXYGEN_SECONDS = 600;
export const DIAL_STOPS_NEEDED = 3;

// Green band half-width (in dial units, needle sweeps -100..100) per stop.
export const DIAL_BANDS = [26, 18, 11];

export function createState() {
  return {
    phase: 'playing', // 'playing' | 'escaped' | 'out-of-air'
    oxygen: OXYGEN_SECONDS,
    inventory: [], // 'fuse' | 'crank' | 'logbook'
    searched: { toolbox: false, pillow: false },
    locks: { fuse: false, keypad: false, dial: false },
    keypadEntry: '',
    keypadAttempts: 0,
    dialStops: 0,
    dialNeedle: -70,
    dialDirection: 1,
    crankFitted: false,
    hatchTurns: 0,
    hintsUsed: 0,
    message: 'The cable snapped at 812 metres. Three locks stand between you and the hatch.',
    objective: 'Search the cabin. The toolbox and the bunk look promising.',
  };
}

function say(state, message, objective) {
  state.message = message;
  if (objective) state.objective = objective;
  return state;
}

export function has(state, item) {
  return state.inventory.includes(item);
}

export function searchToolbox(state) {
  if (state.searched.toolbox) return say(state, 'Grease, a wrench with no bolt to turn, and nothing else.');
  state.searched.toolbox = true;
  state.inventory.push('fuse');
  return say(
    state,
    'Under the wrench: a spare fuse, ceramic, unbroken. Into your pocket it goes.',
    'The fuse box by the hatch is dark. Seat the spare fuse.',
  );
}

export function searchPillow(state) {
  if (state.searched.pillow) return say(state, 'Just the thin pillow and the smell of machine oil.');
  state.searched.pillow = true;
  state.inventory.push('crank', 'logbook');
  return say(
    state,
    'Under the pillow: the hatch crank handle, and the keeper\'s logbook. "Code is where she rests, then her number."',
    'Read the room: the chart shows where she rests, the hull stencil shows her number.',
  );
}

export function seatFuse(state) {
  if (state.locks.fuse) return say(state, 'The new fuse hums. Power is steady.');
  if (!has(state, 'fuse')) {
    return say(state, 'The fuse box is open and one fuse is blackened through. You need a spare.');
  }
  state.inventory = state.inventory.filter((i) => i !== 'fuse');
  state.locks.fuse = true;
  return say(
    state,
    'Click. The keypad wakes, the lamp steadies, and the dial needle starts to swing. LOCK 1 OPEN.',
    'LOCK 2: the keypad wants four digits. The logbook says: where she rests, then her number.',
  );
}

export function pressKey(state, digit) {
  if (!state.locks.fuse) return say(state, 'The keypad is dead glass. No power, no code.');
  if (state.locks.keypad) return say(state, 'The keypad glows green. That lock is done.');
  if (digit === 'C') {
    state.keypadEntry = '';
    return say(state, 'Entry cleared.');
  }
  if (!/^[0-9]$/.test(digit)) return state;
  if (state.keypadEntry.length >= 4) return state;
  state.keypadEntry += digit;
  if (state.keypadEntry.length < 4) return say(state, `Keypad: ${state.keypadEntry}…`);
  state.keypadAttempts += 1;
  if (state.keypadEntry === KEYPAD_CODE) {
    state.locks.keypad = true;
    state.keypadEntry = '';
    return say(
      state,
      '8127. Depth, then hull. The bolt slides back with a deep clunk. LOCK 2 OPEN.',
      'LOCK 3: equalise the pressure. Stop the dial needle in the green, three times.',
    );
  }
  const wrong = state.keypadEntry;
  state.keypadEntry = '';
  return say(state, `${wrong} — the keypad buzzes red. The room is telling you the code; read it again.`);
}

// Advance the swinging needle. Speed rises a little with each stop made.
export function tickDial(state, dt) {
  if (!state.locks.keypad || state.locks.dial) return state;
  const speed = 55 + state.dialStops * 22;
  state.dialNeedle += state.dialDirection * speed * dt;
  if (state.dialNeedle > 100) { state.dialNeedle = 100; state.dialDirection = -1; }
  if (state.dialNeedle < -100) { state.dialNeedle = -100; state.dialDirection = 1; }
  return state;
}

export function dialBand(state) {
  return DIAL_BANDS[Math.min(state.dialStops, DIAL_BANDS.length - 1)];
}

export function stopDial(state) {
  if (!state.locks.keypad) return say(state, 'The pressure dial is still. It needs power and the keypad bolt drawn first.');
  if (state.locks.dial) return say(state, 'Pressure equalised. The hull ticks as it settles.');
  if (Math.abs(state.dialNeedle) <= dialBand(state)) {
    state.dialStops += 1;
    if (state.dialStops >= DIAL_STOPS_NEEDED) {
      state.locks.dial = true;
      return say(
        state,
        'Third stop, dead centre. Air sighs through the valves and the needles agree. LOCK 3 OPEN.',
        'Fit the crank handle to the hatch wheel and wind her open.',
      );
    }
    return say(state, `In the green. ${state.dialStops} of ${DIAL_STOPS_NEEDED}. The band narrows — again.`);
  }
  return say(state, 'Outside the green — the valve shrieks and the needle swings on. Time it.');
}

export function turnHatch(state) {
  if (!state.locks.dial) {
    const missing = !state.locks.fuse ? 'the fuse' : !state.locks.keypad ? 'the keypad bolt' : 'the pressure dial';
    return say(state, `The hatch wheel will not budge. ${missing[0].toUpperCase() + missing.slice(1)} still holds it.`);
  }
  if (!has(state, 'crank')) return say(state, 'The wheel spindle is bare. It needs its crank handle — search the cabin.');
  if (!state.crankFitted) {
    state.crankFitted = true;
    return say(state, 'The crank handle seats onto the spindle. Now wind: click the wheel, or hold SPACE.');
  }
  state.hatchTurns += 1;
  if (state.hatchTurns >= 8) {
    state.phase = 'escaped';
    return say(state, 'The hatch swings wide and the bell begins her slow rise toward the light.', 'You escaped the Pressure Bell.');
  }
  return say(state, `The wheel grinds round. ${state.hatchTurns} of 8 turns.`);
}

export function tickOxygen(state, dt) {
  if (state.phase !== 'playing') return state;
  state.oxygen = Math.max(0, state.oxygen - dt);
  if (state.oxygen <= 0) {
    state.phase = 'out-of-air';
    say(state, 'The lamp dims to a thread. The bell keeps her secret.', 'Out of air. Press R to dive again.');
  }
  return state;
}

export function hint(state) {
  state.hintsUsed += 1;
  if (!state.searched.toolbox) return say(state, 'Hint: the red toolbox under the chart has not been opened.');
  if (!state.locks.fuse) return say(state, 'Hint: click the fuse box, right of the hatch, with the spare fuse in hand.');
  if (!state.searched.pillow) return say(state, 'Hint: something is hidden under the bunk pillow.');
  if (!state.locks.keypad) return say(state, 'Hint: the chart is circled 812 and the hull is stencilled No. 7. Depth, then hull.');
  if (!state.locks.dial) return say(state, 'Hint: click the dial (or press SPACE) as the needle crosses the green band.');
  if (!state.crankFitted) return say(state, 'Hint: click the hatch wheel to fit the crank, then keep clicking to wind.');
  return say(state, 'Hint: keep winding the hatch wheel.');
}

export function grade(state) {
  if (state.phase !== 'escaped') return null;
  const airLeft = state.oxygen / OXYGEN_SECONDS;
  if (airLeft > 0.72 && state.hintsUsed === 0 && state.keypadAttempts <= 1) return 'S';
  if (airLeft > 0.55) return 'A';
  if (airLeft > 0.35) return 'B';
  if (airLeft > 0.15) return 'C';
  return 'D';
}

export function locksOpen(state) {
  return [state.locks.fuse, state.locks.keypad, state.locks.dial].filter(Boolean).length;
}

// Keyboard input for both players. One job: turn raw key events into the
// per-player intents the fighters read, with edge detection (pressed this
// frame) and double-tap-to-dash detection.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', special: 'Slash',
};

function emptyIntent() {
  return {
    left: false, right: false, jump: false, block: false,
    jab: false, heavy: false, special: false, dash: 0,
  };
}

export function makeInput() {
  const held = new Set();
  const pressed = new Set();
  const lastTap = new Map(); // key code -> time of last keydown (ms)
  const dash = { p1: 0, p2: 0 };

  function onKeyDown(event) {
    const code = event.code;
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();
    if (event.repeat) return;
    const now = performance.now();
    const prev = lastTap.get(code);
    if (prev !== undefined && now - prev < 260) {
      if (code === P1_KEYS.left) dash.p1 = -1;
      if (code === P1_KEYS.right) dash.p1 = 1;
      if (code === P2_KEYS.left) dash.p2 = -1;
      if (code === P2_KEYS.right) dash.p2 = 1;
    }
    lastTap.set(code, now);
    if (!held.has(code)) pressed.add(code);
    held.add(code);
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  function read(map, dashDir) {
    const intent = emptyIntent();
    intent.left = held.has(map.left);
    intent.right = held.has(map.right);
    intent.jump = pressed.has(map.jump);
    intent.block = held.has(map.block);
    intent.jab = pressed.has(map.jab);
    intent.heavy = pressed.has(map.heavy);
    intent.special = pressed.has(map.special);
    intent.dash = dashDir;
    return intent;
  }

  return {
    // Call once per fixed step, after the match has read the intents.
    poll() {
      const p1 = read(P1_KEYS, dash.p1);
      const p2 = read(P2_KEYS, dash.p2);
      const confirm = pressed.has('Enter') || pressed.has('Space');
      dash.p1 = 0;
      dash.p2 = 0;
      pressed.clear();
      return { p1, p2, confirm };
    },
    // True when Enter or Space was pressed this frame (menus). Only valid
    // before poll() clears the frame's presses; poll() returns it too.
    confirmPressed() {
      return pressed.has('Enter') || pressed.has('Space');
    },
    clearPressed() {
      pressed.clear();
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}

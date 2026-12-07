// Starfall Survey — input: keyboard and mouse, nothing else.
// WASD / arrows fly the ship, E scans, P pauses, R restarts, M mutes.
// A mouse click on the map sets a nav waypoint; a click on a HUD button
// presses it. The game never reads the network, only these events.

export function createInput(canvas) {
  const input = {
    thrust: false,
    left: false,
    right: false,
    brake: false,
    scan: false,
    // Mouse position in canvas pixels, updated on every move.
    mouseX: 0,
    mouseY: 0,
    // A click waiting to be consumed by the game (canvas x/y, world x/y).
    click: null,
    // Edge-triggered keys the game consumes once (pause, restart, mute).
    pressed: new Set(),
  };

  const KEYMAP = {
    KeyW: 'thrust', ArrowUp: 'thrust',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyS: 'brake', ArrowDown: 'brake',
    KeyE: 'scan',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (action) {
      input[action] = true;
      event.preventDefault();
    }
    if (['KeyP', 'KeyR', 'KeyM', 'Enter', 'Escape', 'Space'].includes(event.code)) {
      if (!event.repeat) input.pressed.add(event.code);
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input[action] = false;
  });

  window.addEventListener('blur', () => {
    input.thrust = input.left = input.right = input.brake = input.scan = false;
  });

  const updateMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  };

  canvas.addEventListener('mousemove', updateMouse);
  canvas.addEventListener('mousedown', (event) => {
    updateMouse(event);
    input.click = { x: input.mouseX, y: input.mouseY };
  });

  // Touch taps behave like mouse clicks so the game still answers on a
  // trackpad tap, but this is a desktop keyboard-and-mouse game first.
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    const rect = canvas.getBoundingClientRect();
    input.mouseX = touch.clientX - rect.left;
    input.mouseY = touch.clientY - rect.top;
    input.click = { x: input.mouseX, y: input.mouseY };
    event.preventDefault();
  }, { passive: false });

  return input;
}

// Take a pressed key out of the set; returns true only once per press.
export function consumePress(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

// Take the pending click, if any, and clear it.
export function consumeClick(input) {
  const click = input.click;
  input.click = null;
  return click;
}

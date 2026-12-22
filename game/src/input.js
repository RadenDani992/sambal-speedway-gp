// Input: keyboard, mouse and touch, all feeding one small state object.
//   Drive   Arrow keys / WASD        Drift  Shift or Space (hold)
//   Item    E, Enter or click        Pause  P or Esc     Mute  M
//   Mouse   move to steer, hold to accelerate, click uses the item
//   Touch   on-screen pedals and buttons drawn by the HUD

export function createInput(canvas, hooks) {
  const input = {
    left: false, right: false, up: false, down: false,
    drift: false, mouseSteer: 0, mouseActive: false, mouseDown: false,
    touch: { left: false, right: false, gas: false, drift: false },
    pressed: new Set(),
  };
  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ShiftLeft: 'drift', ShiftRight: 'drift', Space: 'drift',
  };
  window.addEventListener('keydown', (event) => {
    if (keyMap[event.code]) {
      input[keyMap[event.code]] = true;
      event.preventDefault();
    }
    if (!event.repeat) {
      input.pressed.add(event.code);
      hooks.onKey?.(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (keyMap[event.code]) input[keyMap[event.code]] = false;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = input.drift = false;
    input.mouseDown = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseSteer = Math.max(-1, Math.min(1, nx * 1.35));
    input.mouseActive = event.pointerType === 'mouse';
    hooks.onPointerMove?.(event, nx);
  });
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture?.(event.pointerId);
    input.mouseDown = true;
    hooks.onPointerDown?.(event);
  });
  const release = (event) => {
    input.mouseDown = false;
    hooks.onPointerUp?.(event);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

// Combined steering -1..1 and pedals, from whichever device is live.
export function readControls(input) {
  let steer = 0;
  if (input.left || input.touch.left) steer -= 1;
  if (input.right || input.touch.right) steer += 1;
  if (steer === 0 && input.mouseActive && Math.abs(input.mouseSteer) > 0.08) {
    steer = input.mouseSteer;
  }
  return {
    steer,
    gas: input.up || input.touch.gas || (input.mouseActive && input.mouseDown),
    brake: input.down,
    drift: input.drift || input.touch.drift,
  };
}

export function consumePress(input, code) {
  if (!input.pressed.has(code)) return false;
  input.pressed.delete(code);
  return true;
}
export function clearPresses(input) {
  input.pressed.clear();
}

// GLOWTIDE — input.js
// Keyboard + mouse state. The player steers with the mouse (Luma follows the
// pointer) or with WASD / arrow keys. Click or Space dashes. Edge detection
// (pressed this frame) lives here so the loop never double-fires a dash.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 640, y: 400, inside: false, clicked: false };
  let dashQueued = false;
  let anyKeyQueued = false;
  let lastKey = '';

  function keyName(e) {
    // Lowercase everything: 'Enter' -> 'enter', 'ArrowUp' -> 'arrowup',
    // single letters already lower. The loop compares lowercase names.
    return e.key.toLowerCase();
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
    }
    if (!keys.has(k)) {
      anyKeyQueued = true;
      lastKey = k;
      if (k === ' ') dashQueued = true;
    }
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    mouse.clicked = true;
    dashQueued = true;
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    mouse.inside = true;
  });

  return {
    mouse,
    isDown(k) {
      return keys.has(k);
    },
    // -1/0/1 per axis from WASD or arrows.
    axes() {
      const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
        (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) -
        (keys.has('w') || keys.has('arrowup') ? 1 : 0);
      return { x, y };
    },
    consumeDash() {
      const d = dashQueued;
      dashQueued = false;
      mouse.clicked = false;
      return d;
    },
    consumeAnyKey() {
      const k = anyKeyQueued ? lastKey : '';
      anyKeyQueued = false;
      return k;
    },
  };
}

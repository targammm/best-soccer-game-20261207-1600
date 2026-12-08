// Keyboard + mouse, kept as plain state the loop reads each tick.
// Mouse clicks aim a pass (own half) or a shot (attacking third);
// the game never needs more than this to be fully playable.
import { KEYS } from './config.js';

export function createInput(canvas, audio) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let paused = false;

  function codeOf(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(codeOf(e));
    if (e.code === 'KeyM') audio.toggleMute();
    if (e.code === 'Escape' || e.code === 'KeyP') paused = !paused;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(codeOf(e));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clickX = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.clickY = ((e.clientY - r.top) / r.height) * canvas.height;
    mouse.clicked = true;
    audio.unlock();
  });

  // Touch fallback: a tap on the canvas counts as a click at that spot.
  canvas.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    const r = canvas.getBoundingClientRect();
    mouse.clickX = ((t.clientX - r.left) / r.width) * canvas.width;
    mouse.clickY = ((t.clientY - r.top) / r.height) * canvas.height;
    mouse.clicked = true;
    audio.unlock();
    e.preventDefault();
  }, { passive: false });

  function dir() {
    let x = 0;
    let y = 0;
    if (KEYS.left.some((k) => keys.has(k))) x -= 1;
    if (KEYS.right.some((k) => keys.has(k))) x += 1;
    if (KEYS.up.some((k) => keys.has(k))) y -= 1;
    if (KEYS.down.some((k) => keys.has(k))) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  return {
    dir,
    isDown(name) {
      return KEYS[name].some((k) => keys.has(k));
    },
    wasPressed(name) {
      return KEYS[name].some((k) => pressed.has(k));
    },
    anyKey() {
      return pressed.size > 0;
    },
    click() {
      return mouse.clicked;
    },
    clickPoint() {
      return { x: mouse.clickX, y: mouse.clickY };
    },
    mousePos() {
      return { x: mouse.x, y: mouse.y };
    },
    isPaused() {
      return paused;
    },
    setPaused(v) {
      paused = v;
    },
    // Called at the end of every tick: edge-triggered state lives one frame.
    endTick() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}

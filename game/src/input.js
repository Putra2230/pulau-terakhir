// Keyboard + pointer input. Held keys are read every frame; discrete presses
// (Enter, P, Space, F, 1, 2) are edge-triggered through `pressed()` so the
// main loop can act on them exactly once per key press.

export function createInput(canvas) {
  const keys = new Set();
  const justPressed = new Set();
  let click = null;
  let clickAt = 0;

  function keyCode(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) justPressed.add(keyCode(e));
    keys.add(keyCode(e));
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyCode(e));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    click = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
    clickAt = performance.now();
  });

  return {
    /** True while the key is held down. */
    held(code) {
      return keys.has(code);
    },
    /** True once, on the frame after the key went down. */
    pressed(code) {
      return justPressed.has(code);
    },
    /** Movement vector from WASD / arrow keys, normalised. */
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    /** The latest pointer-down in canvas coordinates, or null. */
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    clickAgeMs() {
      return performance.now() - clickAt;
    },
    endFrame() {
      justPressed.clear();
    },
  };
}

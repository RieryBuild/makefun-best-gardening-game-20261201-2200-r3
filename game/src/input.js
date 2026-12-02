// CROSSBLOOM — input: keyboard + mouse, one clear job.
// The main loop polls this each frame: `pressed` (keys hit since last frame),
// `clicks` (mouse clicks since last frame), `mouse` (canvas position).
// Call endFrame() after the loop has read them.

export function createInput(canvas) {
  const input = {
    down: new Set(),
    pressed: new Set(),
    clicks: [],
    mouse: { x: -1, y: -1, inside: false },
  };

  const keyName = (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ') return 'space';
    return key;
  };

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['space', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(key);
    input.down.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.down.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    input.down.clear();
  });

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
    input.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = toCanvas(event);
    input.clicks.push({ x: point.x, y: point.y, button: event.button });
  });

  input.endFrame = () => {
    input.pressed.clear();
    input.clicks.length = 0;
  };

  input.wasPressed = (key) => input.pressed.has(key);
  input.isDown = (key) => input.down.has(key);
  return input;
}

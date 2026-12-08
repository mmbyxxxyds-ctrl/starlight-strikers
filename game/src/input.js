// Keyboard input: one small object the rest of the game asks about.
// Tracks held keys, plus single-press edges for pass / shoot / restart.
export class KeyboardInput {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onKeyDown = (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(key);
      this.held.add(key);
    };
    this.onKeyUp = (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.held.delete(key);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  // Movement vector from WASD or the arrow keys, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held.has('a') || this.held.has('ArrowLeft')) x -= 1;
    if (this.held.has('d') || this.held.has('ArrowRight')) x += 1;
    if (this.held.has('w') || this.held.has('ArrowUp')) y -= 1;
    if (this.held.has('s') || this.held.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  get moving() {
    return this.moveVector().x !== 0 || this.moveVector().y !== 0;
  }

  // Hold Shift to sprint; a Shift tap while standing still shoots instead.
  get sprintHeld() {
    return this.held.has('Shift');
  }

  wasPressed(...keys) {
    return keys.some((k) => this.pressed.has(k));
  }

  get passPressed() {
    return this.wasPressed(' ', 'k');
  }

  get shootPressed() {
    return this.wasPressed('j');
  }

  get shootTapPressed() {
    return this.wasPressed('Shift') && !this.moving;
  }

  get restartPressed() {
    return this.wasPressed('r');
  }

  get mutePressed() {
    return this.wasPressed('m');
  }

  // Call once per frame after the game has read the edges.
  endFrame() {
    this.pressed.clear();
  }
}

// Tidebreak input: arrows/WASD steer, the mouse steers too (the skiff eases
// toward the pointer), and the action keys drive the menus. One object owns
// every key and pointer so the game loop reads a single snapshot per frame.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    // Pointer in canvas coordinates; null until the mouse first moves.
    this.pointer = null;
    this.pointerActive = false;
    this._onKeyDown = (event) => this._keyDown(event);
    this._onKeyUp = (event) => this._keyUp(event);
    this._onPointerMove = (event) => this._pointerMove(event);
    this._onPointerDown = (event) => this._pointerDown(event);
    this._onBlur = () => this._blur();
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('blur', this._onBlur);
  }

  _keyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) this.pressed.add(event.key.toLowerCase());
    this.keys.add(event.key.toLowerCase());
  }

  _keyUp(event) {
    this.keys.delete(event.key.toLowerCase());
  }

  _pointerMove(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    this.pointer = { x, y };
    this.pointerActive = true;
  }

  _pointerDown(event) {
    this._pointerMove(event);
    // A click counts as the confirm key for the menus.
    this.pressed.add('enter');
  }

  _blur() {
    this.keys.clear();
    this.pointerActive = false;
  }

  /** Detach every listener (used only by tests that rebuild the game). */
  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('blur', this._onBlur);
  }

  /** True while the key is held (arrows and WASD both work). */
  held(...names) {
    return names.some((name) => this.keys.has(name));
  }

  /** True only on the frame the key went down; consumed by endFrame(). */
  wasPressed(...names) {
    return names.some((name) => this.pressed.has(name));
  }

  /** Steering vector from keys, normalized to length 1. */
  steerVector() {
    let x = 0;
    let y = 0;
    if (this.held('arrowleft', 'a')) x -= 1;
    if (this.held('arrowright', 'd')) x += 1;
    if (this.held('arrowup', 'w')) y -= 1;
    if (this.held('arrowdown', 's')) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  /** Call once per frame after the game has read the input. */
  endFrame() {
    this.pressed.clear();
  }
}

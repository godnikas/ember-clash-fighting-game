// Keyboard + mouse input for Ember Clash.
// Player 1: A/D move, W jump, S block, F jab, G kick, H heavy, T special.
// Player 2: arrows move/jump/block, , jab, . kick, / heavy, Right-Shift special.
// Mouse: click the on-screen buttons on the title and result screens.

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  heavy: 'KeyH',
  special: 'KeyT',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  kick: 'Period',
  heavy: 'Slash',
  special: 'ShiftRight',
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this.anyKey = false;
  }

  attach(canvas) {
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.down.add(event.code);
      this.pressed.add(event.code);
      this.anyKey = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.clicked = true;
      this.anyKey = true;
    });
  }

  /** Held state for one player's movement keys, as -1 / 0 / 1 plus flags. */
  moveState(keys) {
    const left = this.down.has(keys.left) ? 1 : 0;
    const right = this.down.has(keys.right) ? 1 : 0;
    return {
      axis: right - left,
      jump: this.down.has(keys.jump),
      block: this.down.has(keys.block),
    };
  }

  /** Attack keys pressed since the last frame; call once per frame per player. */
  attackPresses(keys) {
    const out = [];
    for (const name of ['jab', 'kick', 'heavy', 'special']) {
      if (this.pressed.has(keys[name])) out.push(name);
    }
    return out;
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** True when the pointer is inside the rectangle and was clicked this frame. */
  clickedRect(x, y, w, h) {
    return (
      this.mouse.clicked &&
      this.mouse.x >= x && this.mouse.x <= x + w &&
      this.mouse.y >= y && this.mouse.y <= y + h
    );
  }

  hoverRect(x, y, w, h) {
    return this.mouse.x >= x && this.mouse.x <= x + w && this.mouse.y >= y && this.mouse.y <= y + h;
  }

  /** Clear per-frame edge state; call at the end of every frame. */
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.anyKey = false;
  }
}

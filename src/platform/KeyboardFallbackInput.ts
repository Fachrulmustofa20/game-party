import { ControllerInputState } from '../net/BinaryProtocol';

/**
 * Tracks PC keyboard state as an optional Player 1 controller fallback.
 */
export class KeyboardFallbackInput {
  private keyState = {
    left: false,
    right: false,
    up: false,
    down: false,
    drift: false,
    item: false,
    boost: false,
  };

  private bound = false;

  bind(): void {
    if (this.bound) return;
    this.bound = true;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  dispose(): void {
    if (!this.bound) return;
    this.bound = false;

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }

  getInput(): ControllerInputState {
    const steer = (this.keyState.left ? -1 : 0) + (this.keyState.right ? 1 : 0);
    return {
      seq: 0,
      steer,
      gas: this.keyState.up,
      brake: this.keyState.down,
      drift: this.keyState.drift,
      item: this.keyState.item,
      boost: this.keyState.boost,
      timestamp: 0,
    };
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.setKey(e.code, true);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.setKey(e.code, false);
  };

  private handleBlur = (): void => {
    this.keyState.left = false;
    this.keyState.right = false;
    this.keyState.up = false;
    this.keyState.down = false;
    this.keyState.drift = false;
    this.keyState.item = false;
    this.keyState.boost = false;
  };

  private setKey(code: string, down: boolean): void {
    switch (code) {
      case 'KeyA':
      case 'ArrowLeft':
        this.keyState.left = down;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keyState.right = down;
        break;
      case 'KeyW':
      case 'ArrowUp':
        this.keyState.up = down;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keyState.down = down;
        break;
      case 'Space':
        this.keyState.drift = down;
        break;
      case 'KeyE':
        this.keyState.item = down;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keyState.boost = down;
        break;
    }
  }
}

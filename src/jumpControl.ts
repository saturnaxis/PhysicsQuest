import { JUMP_SPEED, MAX_JUMPS } from './gameData';

export const LEDGE_GRACE_MS = 90;
export const LANDING_BUFFER_MS = 120;
export const BOOSTED_JUMP_SPEED = 790;

export class JumpControl {
  used = 0;
  private groundedUntil = -Infinity;
  private bufferedUntil = -Infinity;
  private cutSpeed = 0;

  clearBuffer() {
    this.bufferedUntil = -Infinity;
  }

  reset() {
    this.used = 0;
    this.groundedUntil = -Infinity;
    this.clearBuffer();
    this.cutSpeed = 0;
  }

  afterBounce() {
    this.reset();
    this.used = 1;
  }

  step(time: number, supported: boolean, velocityY: number, pressed: boolean, held: boolean, boosted: boolean, doubleJumpHeight = 1) {
    // A contact flag can survive the takeoff frame. Upward motion is airborne.
    const grounded = supported && velocityY >= 0;
    if (grounded) {
      this.used = 0;
      this.groundedUntil = time + LEDGE_GRACE_MS;
      this.cutSpeed = 0;
    }
    if (pressed) this.bufferedUntil = time + LANDING_BUFFER_MS;

    if (time <= this.bufferedUntil) {
      const groundJump = this.used === 0 && time <= this.groundedUntil;
      if (groundJump || this.used < MAX_JUMPS) {
        this.clearBuffer();
        this.groundedUntil = -Infinity;
        this.used = groundJump ? 1 : MAX_JUMPS;
        const speed = (boosted ? BOOSTED_JUMP_SPEED : JUMP_SPEED) * (groundJump ? 1 : Math.sqrt(doubleJumpHeight));
        this.cutSpeed = groundJump && held ? speed * .52 : 0;
        // Keep the second jump's full reach for players who double-tap.
        return { velocity: groundJump && !held ? -speed * .52 : -speed, launched: true };
      }
    }

    if (this.cutSpeed && (!held || velocityY >= 0)) {
      const cut = -this.cutSpeed;
      this.cutSpeed = 0;
      if (velocityY < cut) return { velocity: cut, launched: false };
    }
    return undefined;
  }
}

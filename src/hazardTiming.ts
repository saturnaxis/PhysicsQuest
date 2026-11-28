export class HazardClock {
  private started = 0;
  private pausedAt: number | undefined;
  private pausedDuration = 0;

  reset(time: number) {
    this.started = time;
    this.pausedAt = undefined;
    this.pausedDuration = 0;
  }

  pause(time: number) {
    this.pausedAt ??= time;
  }

  resume(time: number) {
    if (this.pausedAt === undefined) return;
    this.pausedDuration += time - this.pausedAt;
    this.pausedAt = undefined;
  }

  elapsed(time: number) {
    return Math.max(0, (this.pausedAt ?? time) - this.started - this.pausedDuration);
  }
}

export function knockbackVelocity(playerX: number, sourceX: number, facingLeft: boolean) {
  return (Math.sign(playerX - sourceX) || (facingLeft ? 1 : -1)) * 250;
}

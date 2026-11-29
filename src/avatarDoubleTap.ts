// Two consecutive touch taps on the same avatar open its profile, not the expedition.
export const AVATAR_DOUBLE_TAP_MS = 450;
export class AvatarDoubleTap {
  private previous?: { index: number; time: number };
  reset(): void { this.previous = undefined; }
  tap(index: number, time: number, touch: boolean): boolean {
    if (!touch) { this.reset(); return false; }
    const previous = this.previous;
    const elapsed = previous ? time - previous.time : Infinity;
    if (previous?.index === index && elapsed >= 0 && elapsed <= AVATAR_DOUBLE_TAP_MS) {
      this.reset();
      return true;
    }
    this.previous = { index, time };
    return false;
  }
}

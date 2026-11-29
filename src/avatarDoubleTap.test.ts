import { describe, expect, it } from 'vitest';
import { AvatarDoubleTap, AVATAR_DOUBLE_TAP_MS } from './avatarDoubleTap';

describe('menu avatar double tap', () => {
  it('opens on the second timely touch of the same card, then clears the pair', () => {
    const taps = new AvatarDoubleTap();
    expect(taps.tap(2, 100, true)).toBe(false);
    expect(taps.tap(2, 100 + AVATAR_DOUBLE_TAP_MS, true)).toBe(true);
    expect(taps.tap(2, 600, true)).toBe(false);
  });
  it('does not pair taps across cards or outside the time window', () => {
    const taps = new AvatarDoubleTap();
    expect(taps.tap(0, 100, true)).toBe(false);
    expect(taps.tap(1, 200, true)).toBe(false);
    expect(taps.tap(1, 200 + AVATAR_DOUBLE_TAP_MS + 1, true)).toBe(false);
    expect(taps.tap(1, 750, true)).toBe(true);
  });
  it('ignores mouse clicks and clears pending touches on reset', () => {
    const taps = new AvatarDoubleTap();
    expect(taps.tap(0, 100, true)).toBe(false);
    expect(taps.tap(0, 200, false)).toBe(false);
    expect(taps.tap(0, 300, false)).toBe(false);
    expect(taps.tap(0, 400, true)).toBe(false);
    taps.reset();
    expect(taps.tap(0, 500, true)).toBe(false);
    expect(taps.tap(0, 600, true)).toBe(true);
  });
});

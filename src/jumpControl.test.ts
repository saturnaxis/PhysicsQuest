import { describe, expect, it } from 'vitest';
import { JUMP_SPEED } from './gameData';
import { BOOSTED_JUMP_SPEED, JumpControl, LANDING_BUFFER_MS, LEDGE_GRACE_MS } from './jumpControl';

describe('jump timing', () => {
  it('preserves held launch speeds and cuts a released or already-tapped first jump', () => {
    const jump = new JumpControl();
    expect(jump.step(0, true, 0, true, true, false)?.velocity).toBe(-JUMP_SPEED);
    expect(jump.step(16, true, -665, false, false, false)).toEqual({velocity: -JUMP_SPEED * .52, launched: false});
    jump.reset();
    expect(jump.step(0, true, 0, true, true, true)?.velocity).toBe(-BOOSTED_JUMP_SPEED);
    jump.reset();
    expect(jump.step(0, true, 0, true, false, false)?.velocity).toBe(-JUMP_SPEED * .52);
  });

  it('keeps a second full jump and accepts no third airborne jump', () => {
    const jump = new JumpControl();
    jump.step(0, true, 0, true, true, false);
    expect(jump.step(16, true, -665, false, true, false)).toBeUndefined();
    expect(jump.step(33, false, -640, true, false, false)?.velocity).toBe(-JUMP_SPEED);
    expect(jump.step(55, false, -660, true, false, false)).toBeUndefined();
  });

  it('grants a first jump during ledge grace and only an air jump afterward', () => {
    const jump = new JumpControl();
    jump.step(0, true, 0, false, false, false);
    jump.step(LEDGE_GRACE_MS, false, 60, true, true, false);
    expect(jump.used).toBe(1);
    jump.reset();
    jump.step(0, true, 0, false, false, false);
    jump.step(LEDGE_GRACE_MS + 1, false, 60, true, true, false);
    expect(jump.used).toBe(2);
  });

  it('buffers an exhausted airborne press only within the landing window', () => {
    for (const delay of [LANDING_BUFFER_MS, LANDING_BUFFER_MS + 1]) {
      const jump = new JumpControl();
      jump.afterBounce();
      jump.step(0, false, -100, true, true, false);
      jump.step(100, false, 200, true, true, false);
      expect(jump.step(100 + delay, true, 0, false, true, false)?.velocity)
        .toBe(delay === LANDING_BUFFER_MS ? -JUMP_SPEED : undefined);
    }
  });
});

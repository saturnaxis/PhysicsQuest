import { describe, expect, it } from 'vitest';
import { HazardClock, knockbackVelocity } from './hazardTiming';
import { canStomp, NEUTRON_ENCOUNTERS, neutronSweep, rayPhase } from './radiation';

describe('hazard timing', () => {
  it('resumes an emitter warning with the same time remaining', () => {
    const clock = new HazardClock();
    clock.reset(1000);
    clock.pause(4400);
    clock.pause(6000);
    expect(rayPhase(clock.elapsed(9000))).toBe('warning');
    clock.resume(9000);
    expect(rayPhase(clock.elapsed(9299))).toBe('warning');
    expect(rayPhase(clock.elapsed(9300))).toBe('active');
  });

  it('holds a sweeping beam in place across multiple pauses and resets for a new run', () => {
    const clock = new HazardClock();
    const beam = NEUTRON_ENCOUNTERS['NS-1'].beams[0];
    clock.reset(1000);
    clock.pause(6300);
    expect(neutronSweep(clock.elapsed(20000), beam, false)).toEqual(neutronSweep(5300, beam, false));
    clock.resume(20000);
    clock.pause(20100);
    clock.resume(21000);
    expect(clock.elapsed(21100)).toBe(5500);
    clock.pause(21200);
    clock.reset(30000);
    expect(clock.elapsed(30100)).toBe(100);
  });
});

describe('hazard contact rules', () => {
  it('pushes away from both sides and opposite the facing direction for centered hits', () => {
    expect(knockbackVelocity(100, 110, true)).toBe(-250);
    expect(knockbackVelocity(100, 90, false)).toBe(250);
    expect(knockbackVelocity(100, 100, true)).toBe(250);
    expect(knockbackVelocity(100, 100, false)).toBe(-250);
  });

  it('allows stomps on roaming enemies and requires dodging stationary emitters and traps', () => {
    expect(canStomp()).toBe(true);
    expect(canStomp('patrol')).toBe(true);
    expect(canStomp('oscillate')).toBe(true);
    expect(canStomp('emerge')).toBe(false);
    expect(canStomp('blink')).toBe(false);
    expect(canStomp('trap')).toBe(false);
  });
});

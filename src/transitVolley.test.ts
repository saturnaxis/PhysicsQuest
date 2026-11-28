import { describe, expect, it } from 'vitest';
import { TRANSIT_SHOT_RANGE, TRANSIT_SHOT_SPEED, transitShotAngles, transitShotPoint, transitVolleyPhase } from './transitVolley';

describe('transit antagonist volleys', () => {
  it('telegraphs the same cycle before launch and leaves a recovery window', () => {
    const offset = 1350;
    expect(transitVolleyPhase(0, offset).warning).toBe(false);
    const warning = transitVolleyPhase(200, offset);
    const launch = transitVolleyPhase(1250, offset);
    expect(warning).toMatchObject({ warning: true, firing: false });
    expect(launch).toMatchObject({ warning: false, firing: true, flightTime: 0, cycle: warning.cycle });
    expect(transitVolleyPhase(1250 + TRANSIT_SHOT_RANGE / TRANSIT_SHOT_SPEED * 1000 + 1, offset).firing).toBe(false);
  });

  it('varies the upper semicircle each burst and reliably reaches the upper ledges', () => {
    const angles = transitShotAngles(1234, 1);
    expect(angles).toEqual(transitShotAngles(1234, 1));
    expect(angles).not.toEqual(transitShotAngles(1234, 2));
    for (let cycle = 0; cycle < 40; cycle++) {
      const volley = transitShotAngles(1234, cycle);
      expect(volley[0]).toBeGreaterThanOrEqual(0);
      expect(volley[4]).toBeLessThanOrEqual(Math.PI);
      const highShot = transitShotPoint(6040, 512, volley[2], TRANSIT_SHOT_RANGE);
      expect(highShot.y).toBeLessThan(270);
      expect(volley[4] - volley[0]).toBeGreaterThan(2.65);
    }
  });
});

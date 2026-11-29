import { describe, expect, it } from 'vitest';
import { powerHudLayout, POWER_HUD_LABEL_Y, POWER_HUD_METER_Y } from './powerHudLayout';

describe('power-up HUD placement', () => {
  it('starts just after the actual clock width for either health layout', () => {
    expect(powerHudLayout(503, [114])[0]).toEqual({ x: 517, scale: 1 });
    expect(powerHudLayout(535, [114])[0]).toEqual({ x: 549, scale: 1 });
  });
  it('fits all active powers before the reserved menu controls', () => {
    const widths = [110, 130, 120, 100];
    for (const right of [1000, 920, 860]) {
      const slots = powerHudLayout(550, widths, right);
      expect(slots[0].scale).toBeGreaterThan(0);
      slots.forEach((slot, i) => {
        const end = slot.x + widths[i] * slot.scale;
        expect(end).toBeLessThanOrEqual((slots[i + 1]?.x ?? right) + 0.000001);
      });
    }
  });
  it('keeps both labels and meters above the scanner and transit graph', () => {
    expect(POWER_HUD_LABEL_Y).toBeLessThan(POWER_HUD_METER_Y);
    expect(POWER_HUD_METER_Y + 6).toBeLessThan(55);
    expect(powerHudLayout(535, [])).toEqual([]);
  });
});

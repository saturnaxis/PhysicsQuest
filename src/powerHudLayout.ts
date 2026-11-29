/** Keep active-power labels and their six-cell meters on the clock's HUD row. */
export const POWER_HUD_LABEL_Y = 20;
export const POWER_HUD_METER_Y = 44;
export const POWER_HUD_RIGHT = 1000;

export function powerHudLayout(clockRight: number, labelWidths: readonly number[], right = POWER_HUD_RIGHT) {
  const start = clockRight + 14;
  const gap = 10;
  const widths = labelWidths.map(width => Math.max(66, width));
  const needed = widths.reduce((sum, width) => sum + width, 0) + Math.max(0, widths.length - 1) * gap;
  const scale = needed ? Math.max(0, Math.min(1, (right - start) / needed)) : 1;
  let x = start;
  return widths.map(width => {
    const slot = { x, scale };
    x += (width + gap) * scale;
    return slot;
  });
}

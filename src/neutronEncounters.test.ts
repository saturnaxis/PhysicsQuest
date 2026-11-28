import { describe, expect, it } from 'vitest';
import { CHECKPOINT_XS } from './gameData';
import { NEUTRON_ENCOUNTERS, neutronSweep, rayPhase } from './radiation';

describe('neutron-star hazard progression', () => {
  it('gives the first pulsar a longer warning and shorter active sweep than the core pulsars', () => {
    const first = NEUTRON_ENCOUNTERS['NS-1'].beams[0];
    for (const core of NEUTRON_ENCOUNTERS['NS-2'].beams) {
      expect(first.warningMs).toBeGreaterThan(core.warningMs);
      expect(first.activeMs).toBeLessThan(core.activeMs);
    }
    expect(neutronSweep(first.safeMs, first, false)).toEqual({active:false, warning:true, angle:135});
    expect(neutronSweep(first.safeMs + first.warningMs, first, false)).toEqual({active:true, warning:false, angle:135});
  });

  it('keeps authored hazards clear of checkpoint respawns', () => {
    for (const {beams, emitters} of Object.values(NEUTRON_ENCOUNTERS)) {
      for (const checkpoint of CHECKPOINT_XS) {
        for (const emitter of emitters) expect(Math.abs(checkpoint - emitter)).toBeGreaterThan(320);
        for (const beam of beams) {
          expect(Math.abs(checkpoint - beam.x) - beam.length * Math.SQRT1_2).toBeGreaterThan(125);
        }
      }
    }
  });

  it('allows both overlapping attacks and clear crossing windows in the core', () => {
    NEUTRON_ENCOUNTERS['NS-2'].beams.forEach((beam, i) => {
      let overlap = false;
      let clear = 0;
      let longestClear = 0;
      for (let time = 0; time < 12000; time += 50) {
        const sweep = neutronSweep(time, beam, i === 1);
        const emitting = rayPhase(time, (i + 1) * 1300) === 'active';
        overlap ||= sweep.active && emitting;
        clear = sweep.active || emitting ? 0 : clear + 50;
        longestClear = Math.max(longestClear, clear);
      }
      expect(overlap).toBe(true);
      expect(longestClear).toBeGreaterThanOrEqual(1800);
    });
  });
});

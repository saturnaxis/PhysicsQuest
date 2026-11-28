import { describe, expect, it } from 'vitest';
import { RESEARCH_WORLDS, WORLD_WIDTH } from './gameData';
import { levelRoutes } from './levelRoutes';
import { emitterTiming, rayPhase, rayProgress, RAYS, type RayKind } from './radiation';

describe('expedition routes', () => {
  it('provides a distinct floor and checkpoint layout for every level', () => {
    const routes = RESEARCH_WORLDS.flatMap(world => world.levels.map(level => levelRoutes[level.code]));
    expect(new Set(routes.map(route => JSON.stringify(route.ground))).size).toBe(routes.length);
    expect(new Set(routes.map(route => JSON.stringify(route.checkpoints))).size).toBe(routes.length);
    expect(new Set(routes.map(route => route.sampleGoal)).size).toBeGreaterThan(4);
    for (const route of routes) {
      expect(route.ground[0][0]).toBe(0);
      expect(route.ground.at(-1)?.[1]).toBe(WORLD_WIDTH);
      route.ground.slice(1).forEach(([start], i) => {
        const gap = start - route.ground[i][1];
        expect(gap).toBeGreaterThan(0);
        expect(gap).toBeLessThanOrEqual(220);
      });
      for (const [x] of route.checkpoints) {
        expect(route.ground.some(([start, end]) => x >= start + 25 && x <= end - 25)).toBe(true);
      }
    }
  });
});

describe('emitter rhythms', () => {
  it('varies cadence while telegraphing each emission for at least one second', () => {
    const timings = (Object.keys(RAYS) as RayKind[]).map(emitterTiming);
    expect(new Set(timings.map(timing => timing.rest + timing.warning + timing.active + timing.recovery)).size).toBeGreaterThan(2);
    for (const timing of timings) {
      const start = timing.rest + timing.warning;
      expect(timing.warning).toBeGreaterThanOrEqual(1000);
      expect(rayPhase(timing.rest, 0, timing)).toBe('warning');
      expect(rayPhase(start, 0, timing)).toBe('active');
      expect(rayProgress(start + timing.active / 2, 0, timing)).toBeCloseTo(.5);
      expect(rayPhase(start + timing.active, 0, timing)).toBe('recovery');
    }
  });
});

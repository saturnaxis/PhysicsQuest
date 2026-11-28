import { describe, expect, it } from 'vitest';
import { RESEARCH_WORLDS, WORLD_WIDTH } from './gameData';
import { ROOM_DROP_CLEARANCE, ROOM_DROP_Y, ROOM_LAND_Y, secretRoomSites } from './secretRoomSites';
import { levelRoutes } from './levelRoutes';
import { protectedXs } from './variety';

describe('secret room sites', () => {
  it('reserves a solid landing approximately one-fifth of a level ahead', () => {
    for (const { code } of RESEARCH_WORLDS.flatMap(world => world.levels)) {
      const site = secretRoomSites[code]!;
      expect(site.landing - site.entrance).toBeGreaterThanOrEqual(WORLD_WIDTH * .18);
      expect(site.landing - site.entrance).toBeLessThanOrEqual(WORLD_WIDTH * .23);
      for (const x of [site.entrance, site.landing]) {
        expect(protectedXs(code)).toContain(x);
        expect(levelRoutes[code].ground.some(([start, end]) =>
          x >= start + ROOM_DROP_CLEARANCE && x <= end - ROOM_DROP_CLEARANCE,
        )).toBe(true);
      }
    }
    expect(ROOM_DROP_Y).toBeLessThan(ROOM_LAND_Y);
  });
});

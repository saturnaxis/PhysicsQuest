import { GROUND_SEGMENTS } from './gameData';
import type { GroundRange } from './levelRoutes';

export interface JumpObstacle {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const BONUS_LEDGE_Y = 474;

export function findBonusLedgeX(target: number, obstacles: JumpObstacle[], reserved: number[], ground: readonly GroundRange[] = GROUND_SEGMENTS) {
  let best: number | undefined;
  let bestDistance = Infinity;
  for (const [start, end] of ground) {
    for (let x = start + 110; x <= end - 110; x += 10) {
      const distance = Math.abs(x - target);
      if (distance >= bestDistance || reserved.some(other => Math.abs(x - other) < 150)) continue;

      // Leave room to jump beside the solid ledge, then steer onto its top.
      // Reserve the full sweep of a moving platform if it crosses this corridor.
      const verticalClear = obstacles.every(o => o.right <= x-50 || o.left >= x+50 || o.bottom <= BONUS_LEDGE_Y-19-60 || o.top >= BONUS_LEDGE_Y+19+60);
      if (!verticalClear) continue;
      const clear = (left: number, right: number) => obstacles.every(obstacle =>
        obstacle.right <= left || obstacle.left >= right || obstacle.bottom <= 338 || obstacle.top >= 578,
      );
      if (clear(x - 104, x + 64) || clear(x - 64, x + 104)) {
        best = x;
        bestDistance = distance;
      }
    }
  }
  return best;
}

// Return to the main floor after the highest ledge. The exit remains at ground level.
export const PASTA_SCANNER_ROUTE = [
  {x:8610,y:474,kind:'gnocchi'},
  {x:8775,y:380,kind:'spaghetti'},
  {x:8960,y:294,kind:'lasagna'},
] as const;

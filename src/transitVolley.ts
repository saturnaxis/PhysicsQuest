import { seededRandom } from './variety';

export const TRANSIT_SHOT_RANGE = 620;
export const TRANSIT_SHOT_SPEED = 440;
export const TRANSIT_SHOT_RADIUS = 9;

const PERIOD = 4900;
const WARNING = 1050;
const LAUNCH = 2600;
const FLIGHT = TRANSIT_SHOT_RANGE / TRANSIT_SHOT_SPEED * 1000;

export function transitVolleyPhase(elapsed: number, offset: number) {
  const age = elapsed + offset;
  const cycle = Math.floor(age / PERIOD);
  const flightTime = age % PERIOD - LAUNCH;
  const warning = flightTime >= -WARNING && flightTime < 0;
  const firing = flightTime >= 0 && flightTime < FLIGHT;
  return { cycle, flightTime, warning, firing };
}

export function transitShotAngles(seed: number, cycle: number) {
  const random = seededRandom((seed + Math.imul(cycle, 0x9e3779b1)) >>> 0);
  return [0, 45, 90, 135, 180].map(base => {
    const degrees = Math.min(180, Math.max(0, base + (random() * 2 - 1) * 13));
    return degrees * Math.PI / 180;
  });
}

export function transitShotPoint(x: number, y: number, angle: number, distance: number) {
  return { x: x + Math.cos(angle) * distance, y: y - Math.sin(angle) * distance };
}

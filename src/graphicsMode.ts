export type GraphicsMode = 'classic' | 'enhanced';
export const GRAPHICS_MODE_KEY = 'physicsQuestGraphicsMode';
export const EXO_BACKGROUND_ASSETS = [
  ['exo-hd-nebula', 'nebula.webp'],
  ['exo-hd-asteroids', 'asteroids.webp'],
  ['exo-hd-rocky', 'rocky.webp'],
  ['exo-hd-super-earth', 'super-earth.webp'],
  ['exo-hd-neptune', 'neptune.webp'],
  ['exo-hd-gas-giant', 'gas-giant.webp'],
] as const;

export const TRANSIT_BACKGROUND_ASSETS = [
  ['transit-hd-sky', 'sky.webp'],
  ['transit-hd-near-stars', 'near-stars.webp'],
  ['transit-hd-host-star', 'host-star.webp'],
  ['transit-hd-planet', 'occulting-planet.webp'],
] as const;

// Arcade platforms, pickups, and ordinary actors use depth 0. Keep all
// enhanced transit scenery strictly behind that plane, in back-to-front order.
export const TRANSIT_LAYER_DEPTH = { sky: -12, nearStars: -11, hostStar: -10, planet: -9 } as const;

export function readGraphicsMode(storage: Pick<Storage, 'getItem'>): GraphicsMode {
  try { return storage.getItem(GRAPHICS_MODE_KEY) === 'enhanced' ? 'enhanced' : 'classic'; }
  catch { return 'classic'; }
}

export function toggleGraphicsMode(mode: GraphicsMode): GraphicsMode {
  return mode === 'classic' ? 'enhanced' : 'classic';
}

// Each expedition falls back independently if its enhanced art is unavailable.
export function useEnhancedBackground(level: string, mode: GraphicsMode, textureExists: (key: string) => boolean): boolean {
  const assets = level === 'EXO-1' ? EXO_BACKGROUND_ASSETS : level === 'EXO-2' ? TRANSIT_BACKGROUND_ASSETS : undefined;
  return mode === 'enhanced' && assets !== undefined && assets.every(([key]) => textureExists(key));
}

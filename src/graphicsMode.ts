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

export const RESEARCH_BACKGROUND_LEVELS = ['NS-1', 'NS-2', 'CM-1', 'CM-2', 'PER-1', 'PER-2'] as const;
export type ResearchBackgroundLevel = typeof RESEARCH_BACKGROUND_LEVELS[number];
export const RESEARCH_TILE_WIDTH = 2048;
export const RESEARCH_BACKGROUND_LAYERS = [
  { name: 'far', scroll: .15, depth: -12 },
  { name: 'mid', scroll: .35, depth: -11 },
] as const;

export function researchBackgroundAssets(level: string) {
  if (!RESEARCH_BACKGROUND_LEVELS.some(code => code === level)) return undefined;
  const folder = level.toLowerCase().replace('-', '');
  return RESEARCH_BACKGROUND_LAYERS.map(layer => [`research-hd-${folder}-${layer.name}`, `${folder}/${layer.name}.webp`] as const);
}

// Cover every possible camera position, even at the far end of the expedition.
export function backgroundTileCount(worldWidth: number, gameWidth: number, scroll: number): number {
  return Math.ceil((gameWidth + Math.max(0, worldWidth - gameWidth) * scroll) / RESEARCH_TILE_WIDTH);
}

// Each expedition falls back independently if its enhanced art is unavailable.
export function useEnhancedBackground(level: string, mode: GraphicsMode, textureExists: (key: string) => boolean): boolean {
  const assets = level === 'EXO-1' ? EXO_BACKGROUND_ASSETS : level === 'EXO-2' ? TRANSIT_BACKGROUND_ASSETS : researchBackgroundAssets(level);
  return mode === 'enhanced' && assets !== undefined && assets.every(([key]) => textureExists(key));
}

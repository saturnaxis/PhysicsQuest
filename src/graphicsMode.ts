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

export function readGraphicsMode(storage: Pick<Storage, 'getItem'>): GraphicsMode {
  try { return storage.getItem(GRAPHICS_MODE_KEY) === 'enhanced' ? 'enhanced' : 'classic'; }
  catch { return 'classic'; }
}

export function toggleGraphicsMode(mode: GraphicsMode): GraphicsMode {
  return mode === 'classic' ? 'enhanced' : 'classic';
}

// Only EXO-1 is eligible during the pilot. Missing art must not block gameplay.
export function useEnhancedBackground(level: string, mode: GraphicsMode, textureExists: (key: string) => boolean): boolean {
  return level === 'EXO-1' && mode === 'enhanced' && EXO_BACKGROUND_ASSETS.every(([key]) => textureExists(key));
}

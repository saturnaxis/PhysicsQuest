import Phaser from 'phaser';
import { GAME_WIDTH, WORLD_WIDTH } from './gameData';
import { RESEARCH_BACKGROUND_LAYERS, RESEARCH_TILE_WIDTH, backgroundTileCount, researchBackgroundAssets, useEnhancedBackground, type GraphicsMode } from './graphicsMode';

export function preloadResearchArt(scene: Phaser.Scene, level: string, mode: GraphicsMode) {
  if (mode !== 'enhanced') return;
  for (const [key, file] of researchBackgroundAssets(level) ?? []) {
    if (!scene.textures.exists(key)) scene.load.image(key, `${import.meta.env.BASE_URL}assets/enhanced/${file}`);
  }
}

// Return false before drawing anything if a texture is missing. Classic mode
// then uses its existing renderer. No decorative sprite has a physics body.
export function drawEnhancedResearchBackground(scene: Phaser.Scene, level: string, mode: GraphicsMode): boolean {
  const assets = researchBackgroundAssets(level);
  if (!assets || !useEnhancedBackground(level, mode, key => scene.textures.exists(key))) return false;
  scene.cameras.main.setBackgroundColor('#090f20');
  assets.forEach(([key], i) => {
    const { scroll, depth } = RESEARCH_BACKGROUND_LAYERS[i];
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    const count = backgroundTileCount(WORLD_WIDTH, GAME_WIDTH, scroll);
    for (let tile = 0; tile < count; tile++) {
      scene.add.image(tile * RESEARCH_TILE_WIDTH, 0, key).setOrigin(0).setScrollFactor(scroll, 0).setDepth(depth);
    }
  });
  return true;
}

import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, WORLD_WIDTH } from './gameData';
import { EXO_BACKGROUND_ASSETS } from './graphicsMode';

export function preloadExoArt(scene: Phaser.Scene) {
  for (const [key, file] of EXO_BACKGROUND_ASSETS) scene.load.image(key, `${import.meta.env.BASE_URL}assets/enhanced/exo1/${file}`);
}

export function drawEnhancedExoBackground(scene: Phaser.Scene) {
  // The game remains pixel-filtered. Smooth filtering is enabled only for the six
  // pre-rendered background textures; avatars, HUD and collision art stay crisp.
  for (const [key] of EXO_BACKGROUND_ASSETS) scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
  scene.add.image(0, 0, 'exo-hd-nebula').setOrigin(0).setScrollFactor(.12, 0).setDepth(-12);
  const factor = .35;
  const span = GAME_WIDTH + (WORLD_WIDTH - GAME_WIDTH) * factor;
  for (let x = 0; x < span; x += 2048) {
    scene.add.image(x, 0, 'exo-hd-asteroids').setOrigin(0).setScrollFactor(factor, 0).setDepth(-11);
  }
  // Each planet is centered within its matching 2300px research region while
  // moving more slowly than the level. All objects are decorative only.
  const worlds = [
    ['exo-hd-rocky', 0, 400, 330],
    ['exo-hd-super-earth', 2300, 420, 380],
    ['exo-hd-neptune', 4600, 420, 440],
    ['exo-hd-gas-giant', 6900, 420, 540],
  ] as const;
  for (const [key, start, y, size] of worlds) {
    const scroll = .72;
    const x = (start + 1150 - GAME_WIDTH / 2) * scroll + 780;
    scene.add.image(x, y, key).setDisplaySize(size, size).setScrollFactor(scroll, 0).setDepth(-10);
  }
  // Keep the lowest area visually quiet; the original terrain remains on top.
  scene.add.rectangle(0, GAME_HEIGHT - 90, GAME_WIDTH, 90, 0x050a20, .12).setOrigin(0).setScrollFactor(0).setDepth(-9);
}

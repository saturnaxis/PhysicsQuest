import { describe, expect, it } from 'vitest';
import { EXO_BACKGROUND_ASSETS, TRANSIT_BACKGROUND_ASSETS, TRANSIT_LAYER_DEPTH, RESEARCH_BACKGROUND_LEVELS, RESEARCH_BACKGROUND_LAYERS, RESEARCH_TILE_WIDTH, researchBackgroundAssets, backgroundTileCount, GRAPHICS_MODE_KEY, readGraphicsMode, toggleGraphicsMode, useEnhancedBackground } from './graphicsMode';
import { resetProgress } from './progressReset';

describe('enhanced expedition graphics', () => {
  it('defaults to classic and accepts only the saved enhanced value', () => {
    for (const value of [null, 'classic', 'invalid']) expect(readGraphicsMode({getItem: () => value})).toBe('classic');
    expect(readGraphicsMode({getItem: key => key === GRAPHICS_MODE_KEY ? 'enhanced' : null})).toBe('enhanced');
    expect(readGraphicsMode({getItem: () => { throw new Error('unavailable'); }})).toBe('classic');
  });
  it('toggles in either direction', () => {
    expect(toggleGraphicsMode('classic')).toBe('enhanced');
    expect(toggleGraphicsMode('enhanced')).toBe('classic');
  });
  it('only changes supported levels when enhanced is selected and their assets are available', () => {
    expect(useEnhancedBackground('EXO-1', 'enhanced', () => true)).toBe(true);
    expect(useEnhancedBackground('EXO-1', 'classic', () => true)).toBe(false);
    expect(useEnhancedBackground('unknown', 'enhanced', () => true)).toBe(false);
    expect(useEnhancedBackground('EXO-2', 'enhanced', () => true)).toBe(true);
    expect(useEnhancedBackground('EXO-2', 'classic', () => true)).toBe(false);
    for (const [missing] of EXO_BACKGROUND_ASSETS) expect(useEnhancedBackground('EXO-1', 'enhanced', key => key !== missing)).toBe(false);
  });
  it('falls back independently for every missing transit asset', () => {
    for (const [missing] of TRANSIT_BACKGROUND_ASSETS) {
      expect(useEnhancedBackground('EXO-2', 'enhanced', key => key !== missing)).toBe(false);
      expect(useEnhancedBackground('EXO-1', 'enhanced', key => key !== missing)).toBe(true);
    }
    const exo1Keys = new Set<string>(EXO_BACKGROUND_ASSETS.map(([key]) => key));
    const exo2Keys = new Set<string>(TRANSIT_BACKGROUND_ASSETS.map(([key]) => key));
    expect(useEnhancedBackground('EXO-2', 'enhanced', key => exo2Keys.has(key))).toBe(true);
    expect(useEnhancedBackground('EXO-1', 'enhanced', key => exo1Keys.has(key))).toBe(true);
    expect(useEnhancedBackground('EXO-2', 'enhanced', key => exo1Keys.has(key))).toBe(false);
    expect(useEnhancedBackground('EXO-1', 'enhanced', key => exo2Keys.has(key))).toBe(false);
  });
  it('keeps enhanced transit scenery behind all default-depth gameplay objects', () => {
    const { sky, nearStars, hostStar, planet } = TRANSIT_LAYER_DEPTH;
    expect(sky < nearStars && nearStars < hostStar && hostStar < planet && planet < 0).toBe(true);
  });
  it('supports every research expedition and independently falls back on missing art', () => {
    for (const level of RESEARCH_BACKGROUND_LEVELS) {
      const assets = researchBackgroundAssets(level)!;
      expect(assets.length).toBe(2);
      const keys = new Set<string>(assets.map(([key]) => key));
      expect(useEnhancedBackground(level, 'classic', () => true)).toBe(false);
      expect(useEnhancedBackground(level, 'enhanced', key => keys.has(key))).toBe(true);
      for (const [missing] of assets) expect(useEnhancedBackground(level, 'enhanced', key => key !== missing)).toBe(false);
      for (const other of RESEARCH_BACKGROUND_LEVELS.filter(code => code !== level)) expect(useEnhancedBackground(other, 'enhanced', key => keys.has(key))).toBe(false);
    }
  });
  it('keeps research parallax behind gameplay and covers the entire camera travel', () => {
    const [far, mid] = RESEARCH_BACKGROUND_LAYERS;
    expect(far.depth < mid.depth && mid.depth < 0).toBe(true);
    expect(far.scroll > 0 && far.scroll < mid.scroll && mid.scroll < 1).toBe(true);
    for (const layer of RESEARCH_BACKGROUND_LAYERS) {
      const needed = 1280 + (9200 - 1280) * layer.scroll;
      const count = backgroundTileCount(9200, 1280, layer.scroll);
      expect(count * RESEARCH_TILE_WIDTH >= needed).toBe(true);
      expect((count - 1) * RESEARCH_TILE_WIDTH < needed).toBe(true);
    }
  });
  it('uses twelve unique texture keys and paths', () => {
    const assets = RESEARCH_BACKGROUND_LEVELS.flatMap(level => researchBackgroundAssets(level)!);
    expect(new Set(assets.map(([key]) => key)).size).toBe(12);
    expect(new Set(assets.map(([, path]) => path)).size).toBe(12);
  });
  it('preserves graphics preferences through a progress reset', () => {
    const data = new Map([[GRAPHICS_MODE_KEY, 'enhanced'], ['physicsQuestRun:EXO-1', '2']]);
    expect(resetProgress({get length() { return data.size; }, key: i => [...data.keys()][i] ?? null, removeItem: key => {data.delete(key);}})).toBe(1);
    expect(data.get(GRAPHICS_MODE_KEY)).toBe('enhanced');
  });
});

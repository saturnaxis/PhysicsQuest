import { describe, expect, it } from 'vitest';
import { EXO_BACKGROUND_ASSETS, TRANSIT_BACKGROUND_ASSETS, TRANSIT_LAYER_DEPTH, GRAPHICS_MODE_KEY, readGraphicsMode, toggleGraphicsMode, useEnhancedBackground } from './graphicsMode';
import { resetProgress } from './progressReset';

describe('enhanced astronomy graphics', () => {
  it('defaults to classic and accepts only the saved enhanced value', () => {
    for (const value of [null, 'classic', 'invalid']) expect(readGraphicsMode({getItem: () => value})).toBe('classic');
    expect(readGraphicsMode({getItem: key => key === GRAPHICS_MODE_KEY ? 'enhanced' : null})).toBe('enhanced');
    expect(readGraphicsMode({getItem: () => { throw new Error('unavailable'); }})).toBe('classic');
  });
  it('toggles in either direction', () => {
    expect(toggleGraphicsMode('classic')).toBe('enhanced');
    expect(toggleGraphicsMode('enhanced')).toBe('classic');
  });
  it('only changes supported EXO levels when enhanced is selected and their assets are available', () => {
    expect(useEnhancedBackground('EXO-1', 'enhanced', () => true)).toBe(true);
    expect(useEnhancedBackground('EXO-1', 'classic', () => true)).toBe(false);
    for (const level of ['NS-1','NS-2','CM-1','CM-2','PER-1','PER-2']) expect(useEnhancedBackground(level, 'enhanced', () => true)).toBe(false);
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
  it('preserves graphics preferences through a progress reset', () => {
    const data = new Map([[GRAPHICS_MODE_KEY, 'enhanced'], ['physicsQuestRun:EXO-1', '2']]);
    expect(resetProgress({get length() { return data.size; }, key: i => [...data.keys()][i] ?? null, removeItem: key => {data.delete(key);}})).toBe(1);
    expect(data.get(GRAPHICS_MODE_KEY)).toBe('enhanced');
  });
});

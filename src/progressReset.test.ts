import { describe, expect, it } from 'vitest';
import { resetProgress } from './progressReset';
import { avatarUnlocked, playableAvatar } from './avatarAbilities';
import { levelScores } from './scoring';

function store(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  };
}

describe('reset progress', () => {
  it('clears all progression and both score formats while preserving settings and unrelated storage', () => {
    const score = JSON.stringify([{ score: 100, tokens: 1, seconds: 20, date: '2026-11-29' }]);
    const storage = store({
      physicsQuestAvatar: 'curie', physicsQuestDiscoveries: '["sample"]', physicsQuestHighScores: score,
      'physicsQuestRun:EXO-1': '2', 'physicsQuestRun:EXO-2': '1', 'physicsQuestSecret:EXO-1': '1',
      'physicsQuestHighScoresV2:EXO-1': score, 'physicsQuestRun:PER-2': '1',
      physicsQuestMusicVolumeV2: '0.25', physicsQuestFirstLaunchTipSeen: '1', otherGame: 'saved',
    });
    expect(avatarUnlocked('lion', storage)).toBe(true);
    expect(levelScores(storage, 'EXO-1').length).toBe(1);
    expect(levelScores(storage, 'EXO-1', true).length).toBe(1);
    expect(resetProgress(storage)).toBe(8);
    expect(storage.length).toBe(3);
    expect(storage.getItem('physicsQuestMusicVolumeV2')).toBe('0.25');
    expect(storage.getItem('physicsQuestFirstLaunchTipSeen')).toBe('1');
    expect(storage.getItem('otherGame')).toBe('saved');
    expect(playableAvatar(storage.getItem('physicsQuestAvatar'), storage)).toBe('cub');
    expect(avatarUnlocked('lion', storage)).toBe(false);
    expect(avatarUnlocked('einstein', storage)).toBe(false);
    expect(avatarUnlocked('curie', storage)).toBe(false);
    expect(levelScores(storage, 'EXO-1')).toEqual([]);
    expect(levelScores(storage, 'EXO-1', true)).toEqual([]);
  });
  it('is safe to repeat and leaves unrelated similarly named keys alone', () => {
    const storage = store({ physicsQuestRunSettings: 'keep', physicsQuestAvatar: 'cub', 'physicsQuestSecret:CM-2': '1' });
    expect(resetProgress(storage)).toBe(2);
    expect(resetProgress(storage)).toBe(0);
    expect(storage.getItem('physicsQuestRunSettings')).toBe('keep');
  });
});

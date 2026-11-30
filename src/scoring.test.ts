import { describe, expect, it } from 'vitest';
import { carrierDistance, scienceChallenges, TRANSIT_SIGNALS } from './scienceChallenges';
import { levelScores, missionBonuses, sampleSummary, saveLevelScore, SCIENCE_REWARD } from './scoring';

describe('mission scoring', () => {
  it('retains the five best scores separately per level and preserves legacy records', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => { data.set(key, value); },
    };
    const entry = { score: 5000, tokens: 16, seconds: 123, date: '2026-11-28' };
    storage.setItem('physicsQuestHighScores', JSON.stringify([entry, { ...entry, level: 'CM-2' }]));
    for (const score of [100, 600, 200, 300, 400, 500]) {
      saveLevelScore(storage, 'EXO-1', { ...entry, score });
    }
    saveLevelScore(storage, 'CM-2', entry);
    expect(levelScores(storage, 'EXO-1').map(run => run.score)).toEqual([600, 500, 400, 300, 200]);
    expect(levelScores(storage, 'CM-2')).toEqual([entry]);
    expect(levelScores(storage, 'EXO-1', true)).toEqual([entry]);
    expect(levelScores(storage, 'CM-2', true)).toEqual([{ ...entry, level: 'CM-2' }]);
  });

  it('keeps speed below the reward for a single research lab', () => {
    expect(missionBonuses(3, 0).time).toBeLessThan(SCIENCE_REWARD);
    expect(missionBonuses(2, 120)).toEqual({ completion: 3000, health: 1000, time: 480 });
    expect(missionBonuses(1, 420).time).toBe(0);
    expect(sampleSummary(17, 1, 3)).toBe('17 data samples  •  Hidden data 1/3');
  });
});

describe('science comparisons', () => {
  it('distinguishes the two curves by dip shape while the spacing remains identical', () => {
    const challenge = scienceChallenges['EXO-2']!;
    const preferred = TRANSIT_SIGNALS[challenge.answer];
    expect(new Set(preferred.depths).size).toBe(1);
    expect(new Set(preferred.durations).size).toBe(1);
    expect(TRANSIT_SIGNALS[0].days).toEqual(preferred.days);
    expect(new Set(TRANSIT_SIGNALS[0].depths).size).toBeGreaterThan(1);
  });

  it('keeps a carrier in place on pause ticks', () => {
    const track = { label: 'Trap', pauses: [3, 4, 5, 6] };
    expect([2, 3, 4, 5, 6].map(tick => carrierDistance(track, tick))).toEqual([2, 2, 2, 2, 2]);
    expect(carrierDistance(track)).toBe(4);
    expect(carrierDistance({ label: 'Clear', pauses: [] })).toBe(8);
  });
});

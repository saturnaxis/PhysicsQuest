export type ScoreEntry = { score: number; tokens: number; seconds: number; date: string; level?: string };

const LEGACY_KEY = 'physicsQuestHighScores';
const SCORE_PREFIX = 'physicsQuestHighScoresV2:';
export const SCIENCE_REWARD = 750;

type ScoreStore = Pick<Storage, 'getItem' | 'setItem'>;

function readEntries(storage: ScoreStore, key: string): ScoreEntry[] {
  try {
    const data: unknown = JSON.parse(storage.getItem(key) ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.filter(entry => entry && Number.isFinite(entry.score)
      && Number.isInteger(entry.seconds) && entry.seconds >= 0);
  } catch {
    return [];
  }
}

export function levelScores(storage: ScoreStore, level: string, legacy = false) {
  if (legacy) return readEntries(storage, LEGACY_KEY).filter(entry => (entry.level ?? 'EXO-1') === level);
  return readEntries(storage, SCORE_PREFIX + level);
}

export function saveLevelScore(storage: ScoreStore, level: string, entry: ScoreEntry) {
  const entries = [...levelScores(storage, level), entry]
    .sort((a, b) => b.score - a.score || a.seconds - b.seconds)
    .slice(0, 5);
  storage.setItem(SCORE_PREFIX + level, JSON.stringify(entries));
}

export function missionBonuses(hearts: number, seconds: number) {
  return { completion: 3000, health: hearts * 500, time: Math.max(0, 360 - seconds) * 2 };
}

export function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function sampleSummary(regular: number, hidden: number, available: number) {
  return `${regular} data sample${regular === 1 ? '' : 's'}  •  Hidden data ${hidden}/${available}`;
}

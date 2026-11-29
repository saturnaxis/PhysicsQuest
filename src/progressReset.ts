// Only erase saved game progression, never settings or other apps' origin storage.
const PROGRESS_KEYS = new Set([
  'physicsQuestAvatar', 'physicsQuestDiscoveries', 'physicsQuestHighScores',
]);
const PROGRESS_PREFIXES = ['physicsQuestRun:', 'physicsQuestSecret:', 'physicsQuestHighScoresV2:'];

type ResetStore = Pick<Storage, 'length' | 'key' | 'removeItem'>;

export function resetProgress(storage: ResetStore): number {
  // Snapshot before removal because Storage indices shift when a key is deleted.
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key !== null && (PROGRESS_KEYS.has(key) || PROGRESS_PREFIXES.some(prefix => key.startsWith(prefix)))) keys.push(key);
  }
  for (const key of keys) storage.removeItem(key);
  return keys.length;
}

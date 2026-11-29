import { MAX_HEALTH, PLAYER_SPEED } from './gameData';

export type AvatarKey = 'cub' | 'lion' | 'einstein' | 'curie';
type Progress = Pick<Storage, 'getItem'>;
const base = { speed: 1, airControl: 1, doubleJumpHeight: 1, extraHealth: 0, hurtMs: 1500, stompSpeed: 120, stompTolerance: 26, scanRange: 1, scanMs: 6000, scanReadyMs: 9000, powerDuration: 1, sampleReach: 1 };
export type AvatarAbility = typeof base & { role: string; unlock: readonly string[]; stats: readonly number[]; descriptions: readonly string[] };
export const AVATAR_ABILITIES: Record<AvatarKey, AvatarAbility> = {
  cub: { ...base, role: 'The Explorer', unlock: [], stats: [5,3,3,3], speed: 1.15, airControl: 1.15, doubleJumpHeight: 1.10, descriptions: ['Run 15% faster', 'Double-jump height +10%', 'Midair acceleration +15%'] },
  lion: { ...base, role: 'The Guardian', unlock: ['EXO-1','EXO-2'], stats: [3,5,3,3], extraHealth: 1, hurtMs: 1950, stompSpeed: 100, stompTolerance: 34, descriptions: ['One extra heart (4 total)', 'Damage invulnerability +30%', 'More forgiving enemy stomps'] },
  einstein: { ...base, role: 'The Theorist', unlock: ['NS-1','NS-2'], stats: [3,3,5,3], scanRange: 1.3, scanMs: 8000, scanReadyMs: 7000, descriptions: ['Scanner range +30%', 'Scan lasts 8 seconds', 'Scanner ready 7 seconds after activation'] },
  curie: { ...base, role: 'The Experimentalist', unlock: ['CM-1','CM-2'], stats: [3,3,3,5], powerDuration: 1.3, sampleReach: 1.25, descriptions: ['Timed power-ups last 30% longer', 'Sample pickup reach +25%'] },
};
export function avatarUnlocked(key: AvatarKey, storage: Progress): boolean {
  return AVATAR_ABILITIES[key].unlock.every(level => { const n = Number(storage.getItem('physicsQuestRun:'+level)); return Number.isFinite(n) && n > 0; });
}
export function playableAvatar(saved: string | null, storage: Progress): AvatarKey {
  return saved !== null && Object.prototype.hasOwnProperty.call(AVATAR_ABILITIES, saved) && avatarUnlocked(saved as AvatarKey, storage) ? saved as AvatarKey : 'cub';
}
export const avatarSpeed = (a: AvatarAbility, boosted = false) => (boosted ? 410 : PLAYER_SPEED)*a.speed;
export const avatarHealth = (a: AvatarAbility) => MAX_HEALTH+a.extraHealth;
export const avatarPowerMs = (a: AvatarAbility, duration: number) => Math.round(duration*a.powerDuration);
export function sampleInReach(a: AvatarAbility, dx: number, dy: number, halfWidth: number, halfHeight: number): boolean {
  return Math.abs(dx) < halfWidth*a.sampleReach && Math.abs(dy) < halfHeight*a.sampleReach;
}

import { describe, expect, it } from 'vitest';
import { AVATAR_ABILITIES as A, avatarUnlocked, playableAvatar, avatarSpeed, avatarHealth, avatarPowerMs, sampleInReach } from './avatarAbilities';
import { MAX_HEALTH, PLAYER_SPEED, JUMP_SPEED } from './gameData';
import { JumpControl, BOOSTED_JUMP_SPEED } from './jumpControl';

const progress = (...levels: string[]) => ({ getItem: (key: string) => levels.some(level => key === 'physicsQuestRun:'+level) ? '1' : null });

describe('researcher progression', () => {
  it('starts with just the cub and validates saved choices', () => {
    expect(avatarUnlocked('cub',progress())).toBe(true);
    for (const key of ['lion','einstein','curie'] as const) expect(avatarUnlocked(key,progress())).toBe(false);
    for (const saved of [null,'lion','einstein','curie','toString','invalid']) expect(playableAvatar(saved,progress())).toBe('cub');
  });
  it('requires both levels of the relevant area and no secret-room completion', () => {
    for (const [key,first,second] of [['lion','EXO-1','EXO-2'],['einstein','NS-1','NS-2'],['curie','CM-1','CM-2']] as const) {
      expect(avatarUnlocked(key,progress(first))).toBe(false);
      expect(avatarUnlocked(key,progress(second))).toBe(false);
      expect(avatarUnlocked(key,progress(first,second))).toBe(true);
      expect(playableAvatar(key,progress(first,second))).toBe(key);
    }
    expect(avatarUnlocked('einstein',progress('NS-1','NS-2'))).toBe(true);
    expect(avatarUnlocked('lion',progress('NS-1','NS-2'))).toBe(false);
  });
  it('ignores malformed completion records', () => {
    for (const value of ['NaN','Infinity','-1','0','']) expect(avatarUnlocked('lion',{getItem:()=>value})).toBe(false);
  });
  it('makes the cub faster and changes only the second jump height', () => {
    expect(avatarSpeed(A.cub)).toBeCloseTo(PLAYER_SPEED*1.15);
    expect(avatarSpeed(A.cub,true)).toBeCloseTo(410*1.15);
    expect(A.cub.airControl).toBe(1.15);
    const jump=new JumpControl();
    expect(jump.step(0,true,0,true,true,false,A.cub.doubleJumpHeight)?.velocity).toBe(-JUMP_SPEED);
    expect(jump.step(100,false,-400,true,true,false,A.cub.doubleJumpHeight)?.velocity).toBeCloseTo(-JUMP_SPEED*Math.sqrt(1.10));
    expect(jump.step(150,false,-400,true,true,false,A.cub.doubleJumpHeight)).toBeUndefined();
    jump.reset();jump.step(0,true,0,true,true,true,A.cub.doubleJumpHeight);
    expect(jump.step(100,false,-400,true,true,true,A.cub.doubleJumpHeight)?.velocity).toBeCloseTo(-BOOSTED_JUMP_SPEED*Math.sqrt(1.10));
  });
  it('gives the guardian additional health, invulnerability, and stomp tolerance', () => {
    expect(avatarHealth(A.lion)).toBe(MAX_HEALTH+1);
    expect(A.lion.hurtMs).toBe(1950);
    expect(A.lion.stompSpeed).toBeLessThan(A.cub.stompSpeed);
    expect(A.lion.stompTolerance).toBeGreaterThan(A.cub.stompTolerance);
  });
  it('gives Einstein a larger and longer scan with shorter reactivation timing', () => {
    expect(A.einstein.scanRange).toBe(1.3);
    expect(A.einstein.scanMs).toBe(8000);
    expect(A.einstein.scanReadyMs).toBe(7000);
    expect(A.cub.scanMs).toBe(6000);
    expect(A.cub.scanReadyMs).toBe(9000);
  });
  it('extends Curie power-ups and sample pickup reach without modifying health', () => {
    expect(avatarPowerMs(A.curie,8000)).toBe(10400);
    expect(avatarPowerMs(A.curie,9000)).toBe(11700);
    expect(avatarPowerMs(A.curie,10000)).toBe(13000);
    expect(sampleInReach(A.curie,24,0,20,20)).toBe(true);
    expect(sampleInReach(A.cub,24,0,20,20)).toBe(false);
    expect(sampleInReach(A.curie,26,0,20,20)).toBe(false);
    expect(avatarHealth(A.curie)).toBe(MAX_HEALTH);
  });
  it('retains baseline movement and jump for standard secret-room callers', () => {
    expect(avatarSpeed(A.einstein)).toBe(PLAYER_SPEED);
    const jump=new JumpControl();jump.step(0,true,0,true,true,false);
    expect(jump.step(100,false,-400,true,true,false)?.velocity).toBe(-JUMP_SPEED);
  });
});

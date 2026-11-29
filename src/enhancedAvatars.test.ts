import { describe, expect, it } from 'vitest';
import { avatarTextureKey, classicAvatarKey, enhancedAvatarKey, ENHANCED_AVATAR_ASSETS, AVATAR_FRAME_SIZE, AVATAR_IDS, AVATAR_POSES } from './enhancedAvatars';

describe('enhanced avatar texture selection', () => {
  it('builds stable classic and enhanced keys', () => {
    expect(classicAvatarKey('cub')).toBe('cub');
    expect(classicAvatarKey('cub', 'run0')).toBe('cub-run0');
    expect(enhancedAvatarKey('cub')).toBe('hd-avatar-cub');
    expect(enhancedAvatarKey('cub', 'run0')).toBe('hd-avatar-cub-run0');
  });

  it('uses enhanced frames only when enhanced mode is active and textures exist', () => {
    expect(avatarTextureKey('lion', 'run1', 'classic', () => true)).toBe('lion-run1');
    expect(avatarTextureKey('lion', 'run1', 'enhanced', () => true)).toBe('hd-avatar-lion-run1');
    expect(avatarTextureKey('lion', 'run1', 'enhanced', () => false)).toBe('lion-run1');
  });

  it('supports idle frames without a pose suffix', () => {
    expect(avatarTextureKey('curie', undefined, 'enhanced', () => true)).toBe('hd-avatar-curie');
    expect(avatarTextureKey('curie', undefined, 'enhanced', key => key === 'hd-avatar-curie')).toBe('curie');
    expect(avatarTextureKey('curie', undefined, 'enhanced', () => false)).toBe('curie');
  });
});

describe('bundled cartoon animation sets', () => {
  it('includes exactly nine local frames per avatar with stable keys and dimensions', () => {
    expect(AVATAR_FRAME_SIZE).toEqual([44, 58]);
    expect(ENHANCED_AVATAR_ASSETS.length).toBe(36);
    expect(new Set(ENHANCED_AVATAR_ASSETS.map(a => a.key)).size).toBe(36);
    for(const avatar of AVATAR_IDS)for(const pose of AVATAR_POSES){
      const key = enhancedAvatarKey(avatar, pose);
      expect(ENHANCED_AVATAR_ASSETS.find(a => a.key === key)?.file).toBe(`assets/enhanced/avatars/${classicAvatarKey(avatar, pose)}.webp`);
    }
  });
  it('falls back for the entire animation if any frame is missing', () => {
    const exists = (key: string) => key !== 'hd-avatar-lion-hurt';
    for(const pose of AVATAR_POSES)expect(avatarTextureKey('lion', pose, 'enhanced', exists)).toBe(classicAvatarKey('lion', pose));
    expect(avatarTextureKey('cub', 'run0', 'enhanced', exists)).toBe('hd-avatar-cub-run0');
  });
});

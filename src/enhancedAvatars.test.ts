import { describe, expect, it } from 'vitest';
import { avatarTextureKey, classicAvatarKey, enhancedAvatarKey } from './enhancedAvatars';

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
    expect(avatarTextureKey('curie', undefined, 'enhanced', key => key === 'hd-avatar-curie')).toBe('hd-avatar-curie');
    expect(avatarTextureKey('curie', undefined, 'enhanced', () => false)).toBe('curie');
  });
});

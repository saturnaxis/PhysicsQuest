import type { GraphicsMode } from './graphicsMode';

export const AVATAR_IDS = ['cub', 'lion', 'einstein', 'curie'] as const;
export const AVATAR_POSES = [undefined, 'run0', 'run1', 'run2', 'run3', 'rise', 'fall', 'double', 'hurt'] as const;
export const AVATAR_FRAME_SIZE = [44, 58] as const;
export const classicAvatarKey = (avatar: string, pose?: string) => pose ? `${avatar}-${pose}` : avatar;
export const enhancedAvatarKey = (avatar: string, pose?: string) => `hd-avatar-${classicAvatarKey(avatar, pose)}`;
export const ENHANCED_AVATAR_ASSETS = AVATAR_IDS.flatMap(avatar => AVATAR_POSES.map(pose => ({
  key: enhancedAvatarKey(avatar, pose),
  file: `assets/enhanced/avatars/${classicAvatarKey(avatar, pose)}.webp`,
})));

export function avatarTextureKey(avatar: string, pose: string | undefined, mode: GraphicsMode, exists: (key: string) => boolean) {
  // Select a complete animation set so a missing image never causes a character
  // to alternate between Classic and Enhanced while running or jumping.
  const complete = mode === 'enhanced' && AVATAR_POSES.every(p => exists(enhancedAvatarKey(avatar, p)));
  return complete && exists(enhancedAvatarKey(avatar, pose)) ? enhancedAvatarKey(avatar, pose) : classicAvatarKey(avatar, pose);
}

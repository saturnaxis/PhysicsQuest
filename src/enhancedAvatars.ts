import type { GraphicsMode } from './graphicsMode';

export const classicAvatarKey = (avatar: string, pose?: string) => pose ? `${avatar}-${pose}` : avatar;
export const enhancedAvatarKey = (avatar: string, pose?: string) => pose ? `hd-avatar-${avatar}-${pose}` : `hd-avatar-${avatar}`;

export function avatarTextureKey(avatar: string, pose: string | undefined, mode: GraphicsMode, exists: (key: string) => boolean) {
  const enhanced = enhancedAvatarKey(avatar, pose);
  return mode === 'enhanced' && exists(enhanced) ? enhanced : classicAvatarKey(avatar, pose);
}

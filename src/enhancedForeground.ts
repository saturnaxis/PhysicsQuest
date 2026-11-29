import type { GraphicsMode } from './graphicsMode';

export const FOREGROUND_BIOMES = ['space','neutron','matter','lab'] as const;
export const FOREGROUND_DIMENSIONS: Readonly<Record<string, readonly [number,number]>> = {
  ...Object.fromEntries(FOREGROUND_BIOMES.flatMap(b => [
    ...['middle','left','right','both'].map(edge => [`floor-${b}-${edge}`, [64,64] as const]),
    [`ledge-${b}`, [96,38] as const], [`station-${b}`, [120,110] as const],
  ])),
  'pasta-gnocchi':[96,38], 'pasta-spaghetti':[96,38], 'pasta-lasagna':[96,38],
  token:[34,34], 'token-glint':[34,34], sample:[34,34], 'sample-glint':[34,34],
  boost:[46,50], shield:[48,52], speed:[50,48], energy:[48,50], exciton:[48,50], mobility:[48,50], spring:[48,50], evidence:[48,50], motion:[48,50],
  'checkpoint-pole':[14,70], 'checkpoint-banner':[34,24], pulsar:[90,90],
  binaryEnemy:[64,50], noiseEnemy:[64,50], glitchEnemy:[64,50], crustEnemy:[64,50], vortexEnemy:[64,50],
  goal:[100,120], 'goal-solar':[100,120], 'emitter-base':[56,14],
};
export const enhancedForegroundKey = (key: string) => `hd-main-${key}`;
export function foregroundTexture(key: string, mode: GraphicsMode, exists: (key:string)=>boolean): string {
  const enhanced=enhancedForegroundKey(key);
  // Both animation frames must exist or the pickup stays Classic throughout.
  const pair=key==='token'||key==='sample' ? `${enhanced}-glint` : undefined;
  return mode==='enhanced' && Object.hasOwn(FOREGROUND_DIMENSIONS,key) && exists(enhanced) && (!pair||exists(pair)) ? enhanced : key;
}

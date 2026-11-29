import { describe, expect, it } from 'vitest';
import { makeAvatarArt, makeCollectibleArt, makeEnemyArt, makeLandmarkArt, makeMenuBadgeArt } from './gameArt';

describe('main-level pixel textures', () => {
  it('preserves the original sprite dimensions and adds the solar landmark and badges', () => {
    const dimensions: Record<string,number[]> = {};
    const rects: number[][] = [];
    const mock = { fillStyle: () => mock, fillRect: (...args:number[]) => {rects.push(args);return mock;} };
    const g = mock as unknown as Parameters<typeof makeCollectibleArt>[0];
    const texture = (key:string,width:number,height:number,draw:()=>void) => {
      expect(dimensions[key]).toBeUndefined();
      dimensions[key]=[width,height];
      rects.length=0;
      draw();
      expect(rects.length).toBeGreaterThan(0);
      for(const [x,y,w,h] of rects){
        expect([x,y,w,h].every(n=>Number.isFinite(n)&&n%2===0)).toBe(true);
        expect(w).toBeGreaterThan(0);expect(h).toBeGreaterThan(0);
        expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);
        expect(x+w).toBeLessThanOrEqual(width);expect(y+h).toBeLessThanOrEqual(height);
      }
    };
    makeCollectibleArt(g,texture);makeEnemyArt(g,texture);makeLandmarkArt(g,texture);makeMenuBadgeArt(g,texture);
    expect(dimensions).toEqual({token:[34,34],'token-glint':[34,34],sample:[34,34],'sample-glint':[34,34],'checkpoint-pole':[14,70],'checkpoint-banner':[34,24],boost:[46,50],shield:[48,52],speed:[50,48],energy:[48,50],exciton:[48,50],mobility:[48,50],spring:[48,50],evidence:[48,50],motion:[48,50],binaryEnemy:[64,50],noiseEnemy:[64,50],glitchEnemy:[64,50],crustEnemy:[64,50],vortexEnemy:[64,50],pulsar:[90,90],goal:[100,120],'goal-solar':[100,120],'menu-star':[24,24],'menu-secret':[24,24]});
  });
});

describe('avatar facing and run cycle', () => {
  it('keeps all 36 avatar frames on the pixel grid and inside the original texture', () => {
    const frames = new Map<string, Uint32Array>();
    let pixels = new Uint32Array(44*58), color = 0;
    const mock = { fillStyle: (c:number) => {color=c;return mock;}, fillRect: (x:number,y:number,w:number,h:number) => {
      expect([x,y,w,h].every(n=>Number.isInteger(n)&&n%2===0)).toBe(true);
      expect(x>=0&&y>=0&&x+w<=44&&y+h<=58).toBe(true);
      for(let row=y;row<y+h;row++)pixels.fill(color,row*44+x,row*44+x+w);
      return mock;
    }};
    makeAvatarArt(mock as unknown as Parameters<typeof makeAvatarArt>[0], (key,w,h,draw)=>{
      expect([w,h]).toEqual([44,58]);pixels=new Uint32Array(w*h);draw();frames.set(key,pixels);
    });
    expect(frames.size).toBe(36);
    for(const key of ['cub','lion','einstein','curie']){
      const runFrames = [0,1,2,3].map(i=>frames.get(`${key}-run${i}`)!);
      expect(new Set(runFrames.map(frame=>Array.from(frame).join(','))).size).toBe(4);
      for(const frame of runFrames){
        // The projecting nose is on the right, beyond the rear hair silhouette.
        expect([16,18,20,22].some(y=>frame[y*44+40]===0x1c1731)).toBe(true);
      }
    }
  });
});

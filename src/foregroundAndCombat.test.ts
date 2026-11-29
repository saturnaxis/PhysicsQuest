import { describe, expect, it } from 'vitest';
import { FOREGROUND_DIMENSIONS, foregroundTexture, enhancedForegroundKey } from './enhancedForeground';
import { makeTerrainArt, makeCollectibleArt, makeEnemyArt, makeLandmarkArt } from './gameArt';
import { antagonistAngles, antagonistPattern, antagonistPhase, shotDistance } from './antagonistProjectiles';
import { TRANSIT_SHOT_RANGE, TRANSIT_SHOT_SPEED, transitShotPoint } from './transitVolley';
import { RESEARCH_ENEMIES, emitterTiming, type RayKind } from './radiation';
import { RESEARCH_WORLDS } from './gameData';

describe('Enhanced foreground assets',()=>{
  it('matches every existing foreground texture’s native dimensions',()=>{
    const actual:Record<string,readonly [number,number]>={};
    const mock={fillStyle:()=>mock,fillRect:()=>mock};
    const g=mock as unknown as Parameters<typeof makeTerrainArt>[0];
    const texture=(key:string,w:number,h:number,_draw:()=>void)=>{actual[key]=[w,h];};
    makeTerrainArt(g,texture);makeCollectibleArt(g,texture);makeEnemyArt(g,texture);makeLandmarkArt(g,texture);
    for(const [key,size] of Object.entries(actual))expect(FOREGROUND_DIMENSIONS[key]).toEqual(size);
    expect(Object.keys(FOREGROUND_DIMENSIONS).length).toBe(Object.keys(actual).length+5);
  });
  it('keeps Classic keys and uses independent fallback for missing files',()=>{
    for(const key of Object.keys(FOREGROUND_DIMENSIONS)){
      expect(foregroundTexture(key,'classic',()=>true)).toBe(key);
      expect(foregroundTexture(key,'enhanced',()=>true)).toBe(enhancedForegroundKey(key));
      expect(foregroundTexture(key,'enhanced',()=>false)).toBe(key);
    }
    expect(foregroundTexture('cub','enhanced',()=>true)).toBe('cub');
  });
  it('never selects a partial glint pair',()=>{
    for(const key of ['token','sample'])expect(foregroundTexture(key,'enhanced',k=>!k.endsWith('-glint'))).toBe(key);
  });
});

describe('long-range antagonist projectiles',()=>{
  it('provides a full 620 px flight with time to recover, even for short emission phases',()=>{
    expect(TRANSIT_SHOT_RANGE).toBe(620);
    const flight=TRANSIT_SHOT_RANGE/TRANSIT_SHOT_SPEED*1000;
    expect(shotDistance(-100)).toBe(0);expect(shotDistance(flight/2)).toBeCloseTo(310);expect(shotDistance(flight+100)).toBe(620);
    for(const kind of ['alpha','beta','gamma','infrared','xray'] as RayKind[]){
      const t=emitterTiming(kind),start=t.rest+t.warning;
      expect(antagonistPhase(start-1,0,kind)).toMatchObject({warning:true,firing:false});
      expect(antagonistPhase(start,0,kind)).toMatchObject({warning:false,firing:true});
      expect(antagonistPhase(start+flight-1,0,kind).firing).toBe(true);
      expect(antagonistPhase(start+flight+1,0,kind).firing).toBe(false);
      expect(t.active+t.recovery).toBeGreaterThan(flight);
    }
  });
  it('varies single and fan directions without restricting shots to the left',()=>{
    const leftRight=new Set<string>();let steep=false;
    for(let cycle=0;cycle<100;cycle++){
      const single=antagonistAngles(1234,cycle,'single');expect(single).toHaveLength(1);
      expect(single[0]).toBeGreaterThanOrEqual(0);expect(single[0]).toBeLessThanOrEqual(Math.PI);
      const point=transitShotPoint(1000,520,single[0],TRANSIT_SHOT_RANGE);
      if(point.x<900)leftRight.add('left');if(point.x>1100)leftRight.add('right');if(point.y<280)steep=true;
      expect(antagonistAngles(1234,cycle,'fan')).toHaveLength(5);
      expect(antagonistAngles(1234,cycle,'triple')).toHaveLength(3);
    }
    expect(leftRight.size).toBe(2);expect(steep).toBe(true);
    expect(antagonistAngles(1234,0,'single')).not.toEqual(antagonistAngles(1234,1,'single'));
  });
  it('assigns a firing pattern to every expedition and preserves five-shot EXO-2 bursts',()=>{
    for(const {code} of RESEARCH_WORLDS.flatMap(w=>w.levels)){
      const kinds=RESEARCH_ENEMIES[code];
      for(let i=0;i<4;i++)expect(['single','triple','fan']).toContain(antagonistPattern(code,i,kinds?.[i]?.kind));
    }
    expect(antagonistPattern('EXO-2',0)).toBe('fan');expect(antagonistPattern('NS-1',2,'gamma')).toBe('fan');expect(antagonistPattern('CM-2',1,'xray')).toBe('triple');
  });
});

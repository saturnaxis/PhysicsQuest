import { describe, expect, it } from 'vitest';
import { clearLedgeLayout, groundClearance, ledgesConflict, PLAYER_CLEARANCE, type LedgeEnvelope } from './platformClearance';
import { mainLedgeLayout, reservedScannerLedges } from './mainLedgeLayouts';
import { RESEARCH_WORLDS } from './gameData';
import { levelRoutes } from './levelRoutes';
import { layoutSeed, seededRandom, variedPlatformX, protectedXs } from './variety';
import { BONUS_LEDGE_Y, findBonusLedgeX } from './bonusPlatform';
const ledge=(x:number,y:number,sweep=0):LedgeEnvelope=>({x,y,sweep,width:96,height:38});

describe('main expedition headroom',()=>{
  it('leaves at least 60 px of visual clearance over the floor and between overlapping ledges',()=>{
    const source=[ledge(500,525),ledge(500,465)];const result=clearLedgeLayout(source,[[0,9200]]);
    expect(PLAYER_CLEARANCE).toBe(60);expect(source[0].y).toBe(525);
    expect(result.every(p=>groundClearance(p,[[0,9200]])>=PLAYER_CLEARANCE)).toBe(true);
    expect(ledgesConflict(result[0],result[1])).toBe(false);
  });
  it('checks a moving ledge’s entire sweep, not just its current position',()=>{
    const a=ledge(500,490,120),b=ledge(700,440,80);expect(ledgesConflict(a,b)).toBe(true);
    const result=clearLedgeLayout([a,b],[[0,9200]]);expect(ledgesConflict(result[0],result[1])).toBe(false);
    expect(result.map(p=>p.sweep)).toEqual([120,80]);
  });
  it('keeps nonoverlapping climbing steps and protected horizontal positions intact',()=>{
    const a=ledge(500,450),b=ledge(605,390);expect(clearLedgeLayout([a,b],[[0,9200]])).toEqual([a,b]);
    const c={...ledge(500,420),lockX:true};const result=clearLedgeLayout([a,c],[[0,9200]]);expect(result[1].x).toBe(500);expect(ledgesConflict(result[0],result[1])).toBe(false);
  });
  it('audits all eight real layouts and 100 deterministic replay variations each',()=>{
    for(const {code} of RESEARCH_WORLDS.flatMap(world=>world.levels)){
      const route=levelRoutes[code],reserved=reservedScannerLedges(code),protectedPoints=protectedXs(code);
      for(let run=0;run<=100;run++){
        const input=mainLedgeLayout(code),random=seededRandom(layoutSeed(code,run));
        if(run&&code!=='EXO-2')for(const p of input){
          if(p.height!==38)continue; // extra NS-1 feature ledges are not randomized
          const occupied=input.filter(q=>q!==p&&Math.abs(q.y-p.y)<70).map(q=>q.x);
          const points=[...protectedPoints,...reserved.map(q=>q.x)];
          p.x=variedPlatformX(p.x,p.y,p.sweep,random,points,occupied,route.ground);
        }
        const locked=input.map(p=>({...p,lockX:protectedPoints.some(x=>Math.abs(x-p.x)<100)}));
        const result=clearLedgeLayout(locked,route.ground,reserved);
        for(let i=0;i<result.length;i++){
          const p=result[i];expect(groundClearance(p,route.ground)>=PLAYER_CLEARANCE).toBe(true);
          expect([...result.slice(i+1),...reserved].some(q=>ledgesConflict(p,q))).toBe(false);
          expect(p.y).toBeGreaterThanOrEqual(180);expect(Math.abs(p.x-locked[i].x)).toBeLessThanOrEqual(48);
          if(locked[i].lockX)expect(p.x).toBe(locked[i].x);
        }
      }
    }
  });
  it('reserves vertical headroom for scanner bonus ledges',()=>{
    const obstacles=[{left:450,right:550,top:355,bottom:395}];
    const x=findBonusLedgeX(500,obstacles,[],[[0,1000]]);
    expect(x).toBeDefined();
    expect(x!+50<=450||x!-50>=550).toBe(true);
    expect(groundClearance(ledge(x!,BONUS_LEDGE_Y),[[0,1000]])).toBeGreaterThanOrEqual(PLAYER_CLEARANCE);
  });
});

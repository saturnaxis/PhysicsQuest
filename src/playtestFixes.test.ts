import {describe,it,expect} from 'vitest';
import {cameraOffset,firstConnected,shiftDeadline,sampleProgress,movingLedgeSpeed,safeRespawnY} from './playtestFixes';
import {createSafeStorage} from './safeStorage';
import {resetProgress} from './progressReset';
import {EXPERIMENTS} from './researchData';
import {powerDetails} from './variety';
import {levelRoutes} from './levelRoutes';

describe('student playtest regressions',()=>{
  it('keeps a playable session when obtaining storage throws',()=>{
    const store=createSafeStorage(()=>{throw new Error('blocked')});
    store.setItem('physicsQuestRun:EXO-1','1');store.setItem('music','0.2');
    expect(store.getItem('physicsQuestRun:EXO-1')).toBe('1');
    expect(resetProgress(store)).toBe(1);expect(store.getItem('music')).toBe('0.2');
  });
  it('retains existing and new values if writes become blocked',()=>{
    const backing=createSafeStorage(()=>{throw new Error('blocked')});backing.setItem('prior','yes');
    const store=createSafeStorage(()=>({get length(){return backing.length},key:i=>backing.key(i),getItem:k=>backing.getItem(k),setItem(){throw new Error('quota')},removeItem:k=>backing.removeItem(k),clear:()=>backing.clear()}));
    store.setItem('new','yes');expect(store.getItem('prior')).toBe('yes');expect(store.getItem('new')).toBe('yes');
  });
  it('preserves remaining scan and power time without reviving expired timers',()=>{
    expect(shiftDeadline(6000,1000,8000)).toBe(13000);
    expect(shiftDeadline(500,1000,8000)).toBe(500);
    expect(shiftDeadline(0,1000,8000)).toBe(0);
  });
  it('finds a connected controller beyond slot zero',()=>{
    const active={connected:true,id:'second'};
    expect(firstConnected([null,{connected:false,id:'first'},active])).toBe(active);
    expect(firstConnected([null,{connected:false}])).toBeUndefined();
  });
  it('limits the look-ahead change to a fraction of player speed',()=>{
    const next=cameraOffset(-110,-1,-200,16);
    expect(next).toBeGreaterThan(-110);expect(next+110).toBeLessThanOrEqual(1.28+1e-9);
    expect(cameraOffset(-110,-1,0,16)).toBe(-110);
  });
  it('keeps extra samples without exceeding the required counter',()=>{
    expect(sampleProgress(13,14)).toBe('13/14');expect(sampleProgress(14,14)).toBe('14/14');expect(sampleProgress(17,14)).toBe('14/14 +3');
  });
  it('varies acceleration-zone ledge speed every frame but leaves other levels steady',()=>{
    expect(movingLedgeSpeed('PER-1',5200,0,false)).toBe(115);
    expect(movingLedgeSpeed('PER-1',5200,Math.PI*325,false)).toBe(160);
    expect(movingLedgeSpeed('NS-1',5200,0,false)).toBe(81);
  });
  it('clears intersecting ledges before respawning',()=>{
    expect(safeRespawnY(7140,500,[{left:7100,right:7180,top:484,bottom:512}])).toBe(454);
    expect(safeRespawnY(7140,500,[{left:7200,right:7280,top:484,bottom:512}])).toBe(500);
    expect(levelRoutes['EXO-1'].checkpoints[2][2]).toBe(430);
  });
  it('uses the cart and spring as the two bodies in the third-law pair',()=>{
    const experiment=EXPERIMENTS[2];expect(experiment.explanations[experiment.answer]).toBe('Spring on light cart and light cart on spring');
  });
  it('describes the PER-2 lab bonus without a traversal deadline',()=>{
    expect(powerDetails('PER-2','evidence').effect).toBe('Double the next correct lab explanation');
    expect(powerDetails('PER-1','evidence').duration).toBe(10000);
  });
});

import { describe, expect, it } from 'vitest';
import { RESEARCH_WORLDS } from './gameData';
import { isStomp, roomPuzzles, ARCHIVE_DIVIDER, ARCHIVE_GATE, ARCHIVE_LEDGE_LAYOUT, ROOM_SCAN_MS, PASTA_FEEDBACK, archiveRouteContact } from './secretRoomPuzzles';

describe('walk-in room puzzles', () => {
  it('defines valid clues and controls for every expedition, including wide rooms', () => {
    for (const { code } of RESEARCH_WORLDS.flatMap(world => world.levels)) {
      const puzzle = roomPuzzles[code];
      expect(puzzle.climb).toHaveLength(['EXO-2','NS-2','CM-1','PER-1','PER-2'].includes(code)?0:code==='CM-2'?2:3);
      expect(puzzle.clue).toBeTruthy();
      expect(puzzle.stages.length).toBeLessThanOrEqual(2);
      expect(puzzle.switches).toHaveLength(['EXO-2','CM-1','PER-1'].includes(code)?0:code==='NS-2'?1:['NS-1','CM-2','PER-2'].includes(code)?3:2);
      for (const stage of puzzle.stages) {
        expect(stage.pads).toHaveLength(puzzle.switches.length);
        if(['EXO-2','CM-1','PER-1'].includes(code))expect(stage.answer).toBe(-1);else expect(stage.pads[stage.answer]).toBeTruthy();
      }
    }
  });

  it('requires a player-initiated jump and descending contact', () => {
    expect(isStomp(false, 240, 558, 554)).toBe(false);
    expect(isStomp(true, 0, 554, 554)).toBe(false);
    expect(isStomp(true, -300, 555, 554)).toBe(false);
    expect(isStomp(true, 240, 553, 554)).toBe(false);
    expect(isStomp(true, 240, 578, 554)).toBe(false);
    expect(isStomp(true, 240, 558, 554)).toBe(true);
  });
});


describe('pilot secret rooms', () => {
  it('ends the lower archive route before the solid divider and keeps the gate spanning the entire room height', () => {
    const lower = ARCHIVE_LEDGE_LAYOUT.filter(([,top]) => top >= 500);
    expect(Math.max(...lower.map(([x,,w]) => x+w/2))).toBeLessThan(ARCHIVE_DIVIDER.x);
    expect(ARCHIVE_DIVIDER.y).toBe(430);
    expect(ARCHIVE_DIVIDER.y+ARCHIVE_DIVIDER.height).toBeGreaterThanOrEqual(598);
    expect(ARCHIVE_GATE.x).toBe(1520);
    expect(ARCHIVE_GATE.y).toBe(0);
    expect(ARCHIVE_GATE.height).toBe(720);
    expect(ARCHIVE_LEDGE_LAYOUT.some(([x])=>Number(x)===1554)).toBe(false);
    expect(ARCHIVE_LEDGE_LAYOUT.some(([x,top])=>x===1437&&top===445)).toBe(true);
  });
  it('offers three physical shapes with only Lasagna forming the layered crossing', () => {
    const puzzle=roomPuzzles['NS-1'];
    expect(puzzle.stages[0].pads).toEqual(['Gnocchi','Spaghetti','Lasagna']);
    expect(puzzle.stages[0].answer).toBe(2);
    expect(PASTA_FEEDBACK).toHaveLength(2);
    expect(ROOM_SCAN_MS).toBe(6000);
  });
});

it('only accepts an upper-route landing and sends the wrong route back to the fork', () => {
  expect(archiveRouteContact(1280,376,false).action).toBe('none');
  expect(archiveRouteContact(726,377,false).upperRoute).toBe(true);
  expect(archiveRouteContact(1280,376,true).action).toBe('solve');
  expect(archiveRouteContact(918,523,true).upperRoute).toBe(false);
  expect(archiveRouteContact(1280,542,true)).toEqual({upperRoute:false,action:'return'});
});

import { PASTA_PIT, PASTA_STACK_LAYERS, pastaLayout, canStartPasta, pastaOutcome, canCompletePasta } from './pastaStack';

describe('nuclear pasta stacking model',()=>{
  it('stacks exactly four full-width sheets bottom up, flush with both banks',()=>{
    const sheets=pastaLayout('lasagna');
    expect(sheets).toHaveLength(PASTA_STACK_LAYERS);
    expect(sheets[0].y+sheets[0].height/2).toBe(PASTA_PIT.base);
    expect(sheets[3].y-sheets[3].height/2).toBe(PASTA_PIT.top);
    sheets.forEach((sheet,i)=>{
      expect(sheet.x-sheet.width/2).toBe(PASTA_PIT.left);
      expect(sheet.x+sheet.width/2).toBe(PASTA_PIT.right);
      if(i>0)expect(sheet.y+sheet.height/2).toBe(sheets[i-1].y-sheets[i-1].height/2);
    });
  });
  it('settles clumps and rods deterministically without a walkable top',()=>{
    for(const shape of ['gnocchi','spaghetti'] as const){
      const pieces=pastaLayout(shape);
      expect(pieces).toEqual(pastaLayout(shape));
      expect(pieces.every(piece=>piece.y-piece.height/2>PASTA_PIT.top)).toBe(true);
      expect(pastaOutcome(shape)).toBe('failed');
    }
  });
  it('accepts retries only while idle or failed and requires a ready bridge and grounded crossing',()=>{
    expect(canStartPasta('idle')).toBe(true);
    expect(canStartPasta('failed')).toBe(true);
    expect(canStartPasta('dropping')).toBe(false);
    expect(canStartPasta('ready')).toBe(false);
    expect(canStartPasta('completed')).toBe(false);
    expect(pastaOutcome('lasagna')).toBe('ready');
    expect(canCompletePasta('failed',true,1800)).toBe(false);
    expect(canCompletePasta('ready',false,1800)).toBe(false);
    expect(canCompletePasta('ready',true,1600)).toBe(false);
    expect(canCompletePasta('ready',true,1800)).toBe(true);
    expect(canCompletePasta('completed',true,1800)).toBe(false);
  });
});

import { RELAY_PERIOD_MS, RELAY_ROW_X, RELAY_LOCK, RELAY_UPPER_TOP, RELAY_LOWER_TOP, RELAY_GATE_X, RELAY_PLATFORM_WIDTH, transitPlatformPhase, relayPhaseForMotion, relayLockReady, VORTEX_BALCONY_TOP, VORTEX_BALCONY_LEFT, vortexColumns, vortexCanSolve } from './secretRoomPuzzles';

describe('Lost Signal Relay',()=>{
  it('uses a 1500 ms solid, 400 ms warning and 500 ms ghost repeating beat',()=>{
    expect(RELAY_PERIOD_MS).toBe(2400);
    const samples=[0,1499,1500,1899,1900,2399,2400];
    expect(samples.map(t=>transitPlatformPhase(t,true,0))).toEqual(['solid','solid','warning','warning','ghost','ghost','solid']);
    for(let i=0;i<3;i++)for(let t=0;t<9000;t+=73)expect(transitPlatformPhase(t,true,i)).toBe(transitPlatformPhase(t+RELAY_PERIOD_MS,true,i));
  });
  it('uses deterministic irregular decoys that do not repeat at the transit period',()=>{
    for(let i=0;i<3;i++){
      const times=Array.from({length:100},(_,j)=>j*97);
      const pattern=times.map(t=>transitPlatformPhase(t,false,i));
      expect(pattern).toEqual(times.map(t=>transitPlatformPhase(t,false,i)));
      expect(pattern).not.toEqual(times.map(t=>transitPlatformPhase(t+RELAY_PERIOD_MS,false,i)));
      expect(new Set(pattern).size).toBe(3);
    }
  });
  it('makes reduced-motion routes stable and identifies only two distinct real signals',()=>{
    for(let i=0;i<3;i++)for(const t of [0,1800,2100,2500,5000]){
      expect(relayPhaseForMotion(t,true,i,true)).toBe('solid');
      expect(relayPhaseForMotion(t,false,i,true)).toBe('ghost');
    }
    expect(RELAY_ROW_X).toEqual([680,1000,1320]);
    expect(RELAY_UPPER_TOP).toBeLessThan(RELAY_LOWER_TOP);
    expect(RELAY_LOCK.x+RELAY_LOCK.width/2).toBeLessThan(RELAY_GATE_X);
    expect(RELAY_PLATFORM_WIDTH).toBe(136);
    expect(relayLockReady(new Set([0,0]),true,1460,382)).toBe(false);
    expect(relayLockReady(new Set([0,1]),false,1460,382)).toBe(false);
    expect(relayLockReady(new Set([0,1]),true,1460,598)).toBe(false);
    expect(relayLockReady(new Set([0,1]),true,1000,382)).toBe(false);
    expect(relayLockReady(new Set([0,1]),true,1460,382)).toBe(true);
  });
});

describe('Vortex Chamber',()=>{
  it('models two slow vortices versus four increasing fast lift heights',()=>{
    const slow=vortexColumns(false),fast=vortexColumns(true);
    expect(slow).toHaveLength(2);expect(fast).toHaveLength(4);
    expect(slow.every(c=>c.topY>VORTEX_BALCONY_TOP+150)).toBe(true);
    expect(fast.map(c=>c.x)).toEqual([720,960,1200,1440]);
    expect(fast.map(c=>c.topY)).toEqual([430,360,290,215]);
    expect(fast[3].topY).toBeLessThan(VORTEX_BALCONY_TOP);
    expect(fast[3].x).toBeLessThan(VORTEX_BALCONY_LEFT);
  });
  it('requires fast rotation and a grounded balcony landing, never a ground-floor shortcut',()=>{
    expect(vortexCanSolve(false,true,1600,248)).toBe(false);
    expect(vortexCanSolve(true,false,1600,248)).toBe(false);
    expect(vortexCanSolve(true,true,1500,248)).toBe(false);
    expect(vortexCanSolve(true,true,1910,598)).toBe(false);
    expect(vortexCanSolve(true,true,1600,248)).toBe(true);
  });
});

import { MOLECULE_COLS, MOLECULE_ROWS, CONJUGATED_CHAIN, MOLECULE_DRAIN, MOLECULE_WIDTH, MOLECULE_WOBBLE_MS, MOLECULE_GHOST_MS, isConjugatedRing, moleculeCanSolve, moleculeDrainReady, moleculeDefectPhase, solarChargeStep, solarCanRelease } from './secretRoomPuzzles';

describe('Molecular Workshop',()=>{
  it('defines exactly one conjugated ring per column with alternating row heights',()=>{
    expect(MOLECULE_COLS).toEqual([580,780,980,1180,1380]);
    expect(MOLECULE_ROWS).toEqual([368,486]);
    expect(CONJUGATED_CHAIN).toEqual([0,1,0,0,1]);
    for(let col=0;col<5;col++){
      expect([0,1].filter(row=>isConjugatedRing(col,row as 0|1))).toHaveLength(1);
      expect(isConjugatedRing(col,CONJUGATED_CHAIN[col])).toBe(true);
    }
    expect(isConjugatedRing(-1,0)).toBe(false);
    expect(isConjugatedRing(5,1)).toBe(false);
    expect(MOLECULE_WIDTH).toBe(128);
    expect(MOLECULE_DRAIN.x+MOLECULE_DRAIN.width/2).toBeLessThan(1520);
  });
  it('wobbles for 320 ms and disables a defect for the following 1100 ms',()=>{
    expect(moleculeDefectPhase(-1)).toBe('neutral');
    expect(moleculeDefectPhase(0)).toBe('wobble');
    expect(moleculeDefectPhase(MOLECULE_WOBBLE_MS-1)).toBe('wobble');
    expect(moleculeDefectPhase(MOLECULE_WOBBLE_MS)).toBe('broken');
    expect(moleculeDefectPhase(MOLECULE_WOBBLE_MS+MOLECULE_GHOST_MS-1)).toBe('broken');
    expect(moleculeDefectPhase(MOLECULE_WOBBLE_MS+MOLECULE_GHOST_MS)).toBe('neutral');
  });
  it('requires three distinct lit rings plus the final safe ring or a drain landing from the chain',()=>{
    expect(moleculeCanSolve(new Set([0,4]),true,4,1)).toBe(false);
    expect(moleculeCanSolve(new Set([0,1,4]),true,4,0)).toBe(false);
    expect(moleculeCanSolve(new Set([0,1,4]),false,4,1)).toBe(false);
    expect(moleculeCanSolve(new Set([0,1,2]),true,2,0)).toBe(false);
    expect(moleculeCanSolve(new Set([0,1,2]),true,4,1)).toBe(false);
    expect(moleculeCanSolve(new Set([0,1,4]),true,4,1)).toBe(true);
    expect(moleculeDrainReady(new Set([0,1]),true,true)).toBe(false);
    expect(moleculeDrainReady(new Set([0,1,2]),true,false)).toBe(false);
    expect(moleculeDrainReady(new Set([0,1,2]),false,true)).toBe(false);
    expect(moleculeDrainReady(new Set([0,1,2]),true,true)).toBe(true);
  });
});

describe('Solar Cell Service Bay',()=>{
  it('moves opposite charges in opposite directions and rejects the wrong field',()=>{
    expect(solarChargeStep(1,false)).toEqual({holeTarget:'right',electronTarget:'left',matched:false,state:'mismatch'});
    expect(solarChargeStep(1,true).state).toBe('mismatch');
    expect(solarChargeStep(-1,false)).toEqual({holeTarget:'left',electronTarget:'right',matched:false,state:'trapped'});
    expect(solarChargeStep(-1,true)).toEqual({holeTarget:'left',electronTarget:'right',matched:true,state:'docked'});
  });
  it('accepts trap release only after the correct field traps the electron',()=>{
    for(const phase of ['idle','moving','mismatch','docked'] as const)expect(solarCanRelease(phase)).toBe(false);
    expect(solarCanRelease('trapped')).toBe(true);
    expect(roomPuzzles['CM-2'].switches).toEqual([[780,551],[1140,551],[1220,393]]);
    expect(roomPuzzles['CM-2'].climb).toEqual([[1040,490,128],[1220,415,128]]);
  });
});

import { GRAPH_DURATION_MS, GRAPH_SEGMENT_MS, GRAPH_START_X, GRAPH_START_TOP, GRAPH_TARGET, evaluateGraphSegments, graphSegmentStats, evaluateFairTest, fairCartProgress } from './secretRoomPuzzles';

describe('Graph Track',()=>{
  it('matches the three requested movement and hold segments with forgiving thresholds',()=>{
    expect(evaluateGraphSegments(260,40,260)).toEqual({passed:[true,true,true],solved:true,hint:'Trace matched!'});
    expect(evaluateGraphSegments(260,220,260)).toEqual({passed:[true,false,true],solved:false,hint:'Stay still during the flat middle line!'});
    expect(evaluateGraphSegments(40,20,260)).toEqual({passed:[false,true,true],solved:false,hint:'Walk right on the rising slopes!'});
    expect(evaluateGraphSegments(180,110,180).solved).toBe(true);
    expect(evaluateGraphSegments(179,110,180).solved).toBe(false);
    expect(evaluateGraphSegments(180,111,180).solved).toBe(false);
    expect(evaluateGraphSegments(180,110,179).solved).toBe(false);
    expect(evaluateGraphSegments(-260,0,260).solved).toBe(false);
  });
  it('uses exact segment boundaries and detects movement that returns to the same position',()=>{
    expect(graphSegmentStats(GRAPH_TARGET)).toEqual([420,0,420]);
    expect(graphSegmentStats([{t:0,x:500},{t:1900,x:880},{t:2100,x:920},{t:3000,x:1100},{t:3900,x:900},{t:4100,x:900},{t:6000,x:1300}])).toEqual([400,200,400]);
    expect(evaluateGraphSegments(...graphSegmentStats([{t:0,x:500},{t:2000,x:900},{t:3000,x:1080},{t:4000,x:900},{t:6000,x:1300}])).passed).toEqual([true,false,true]);
  });
  it('defines a six-second trace and a single start sensor rather than quiz pads',()=>{
    expect(GRAPH_DURATION_MS).toBe(6000);expect(GRAPH_SEGMENT_MS).toBe(2000);
    expect(GRAPH_START_X).toBe(500);expect(GRAPH_START_TOP).toBe(551);
    expect(roomPuzzles['PER-1'].climb).toEqual([]);expect(roomPuzzles['PER-1'].switches).toEqual([]);
    expect(roomPuzzles['PER-1'].title).toBe('Graph Track');
  });
});

describe('Fair Test Room',()=>{
  it('accepts only the steeper ramp with the same light cart',()=>{
    expect(evaluateFairTest('steep','light')).toEqual({solved:true,changedCount:1,message:'Fair test! Only ramp steepness changed.'});
    expect(evaluateFairTest('steep','heavy')).toEqual({solved:false,changedCount:2,message:'Two things changed (ramp + cart)! Change only ONE variable.'});
    expect(evaluateFairTest('gentle','light')).toEqual({solved:false,changedCount:0,message:'Both setups are identical! Change ONLY the ramp.'});
    expect(evaluateFairTest('gentle','heavy')).toEqual({solved:false,changedCount:1,message:'That tests cart weight — we want to test a STEEPER ramp!'});
  });
  it('models simultaneous release, faster steep-ramp motion, and bounded cart progress',()=>{
    expect(fairCartProgress('gentle',0)).toBe(0);expect(fairCartProgress('steep',0)).toBe(0);
    expect(fairCartProgress('steep',450)).toBeGreaterThan(fairCartProgress('gentle',450));
    expect(fairCartProgress('steep',620)).toBe(1);expect(fairCartProgress('gentle',620)).toBeLessThan(1);
    expect(fairCartProgress('gentle',900)).toBe(1);expect(fairCartProgress('steep',2000)).toBe(1);
    expect(fairCartProgress('gentle',-100)).toBe(0);
    expect(roomPuzzles['PER-2'].switches).toEqual([[760,551],[980,551],[1220,551]]);
    expect(roomPuzzles['PER-2'].title).toBe('Fair Test Room');
  });
});

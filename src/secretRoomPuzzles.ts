export type RoomStage = {
  task: string;
  pads: readonly string[];
  answer: number;
  hint: string;
};

type RoomPuzzle = {
  title: string;
  climb: readonly (readonly [x: number, top: number, width: number])[];
  switches: readonly (readonly [x: number, top: number])[];
  clue: string;
  stages: readonly RoomStage[];
  complete: string;
};

export const roomPuzzles: Readonly<Record<string, RoomPuzzle>> = {
  'EXO-1': {
    title: 'Planet Archive',
    climb: [[192,490,100],[348,388,112],[497,284,140]],
    switches: [[748,551],[958,551]],
    clue: 'The wall chart shows a small world and a big world.',
    stages: [{task:'Jump onto the SMALL planet switch.', pads:['Big planet','Small planet'], answer:1, hint:'Look for the smaller disk.'}],
    complete: 'Small world archived. Its radius is shorter.',
  },
  'EXO-2': {
    title: 'Lost Signal Relay',
    climb: [], switches: [],
    clue: 'Land on two repeating platforms, then reach the lock. Scan for clues.',
    stages: [{task:'Catch the repeating transit signal.', pads:[], answer:-1, hint:'Real transit dips repeat at a steady period.'}],
    complete: 'Repeated, evenly spaced dips help identify a planet candidate.',
  },
  'NS-1': {
    title: 'Pasta Cavern',
    climb: [[199,490,84],[358,404,95],[207,302,100]],
    switches: [[650,551],[830,551],[1010,551]],
    clue: 'Jump onto a pedestal to test its shape.',
    stages: [{task:'Which nuclear pasta shape stacks into flat layers?', pads:['Gnocchi','Spaghetti','Lasagna'], answer:2, hint:'Compare the structures formed by each shape.'}],
    complete: 'Nuclear lasagna is a predicted layered structure inside neutron stars.',
  },
  'NS-2': {
    title: 'Vortex Chamber',
    climb: [], switches: [[470,551]],
    clue: 'Stomp Spin-Up, then ride the currents to the high balcony.',
    stages: [{task:'Reach the high balcony.', pads:['Spin-Up'], answer:0, hint:'Faster rotation means more quantized vortices.'}],
    complete: 'Faster-spinning superfluids have more quantized vortices. The lifts are an arcade model.',
  },
  'CM-1': {
    title: 'Molecular Workshop',
    climb: [], switches: [],
    clue: 'Scan for connected bonds. Light three different rings, then reach the drain.',
    stages: [{task:'Cross the conjugated chain.', pads:[], answer:-1, hint:'Follow the continuous path of alternating bonds.'}],
    complete: 'Conjugated bonds help charges move through organic semiconductors. Disorder can hinder transport.',
  },
  'CM-2': {
    title: 'Solar Cell Service Bay',
    climb: [[1040,490,128],[1220,415,128]],
    switches: [[780,551],[1140,551],[1220,393]],
    clue: 'Stomp a field arrow. Positive holes follow the field; electrons move opposite it.',
    stages: [{task:'Steer opposite charges to their contacts.', pads:['FIELD ←','FIELD →','TRAP RELEASE'], answer:0, hint:'The hole follows the electric field arrow.'}],
    complete: 'Opposite charges move in opposite directions. Collecting both lets a solar cell deliver current.',
  },
  'PER-1': {
    title: 'Graph Track',
    climb: [], switches: [],
    clue: 'Step onto START to record your motion. Follow the rising, flat, rising graph.',
    stages: [{task:'Be the graph: walk, stop, walk.', pads:[], answer:-1, hint:'A rising position graph means move right; a flat graph means stop.'}],
    complete: 'Trace matched! Rising position means moving right; a flat line means staying still.',
  },
  'PER-2': {
    title: 'Fair Test Room',
    climb: [], switches: [[760,551],[980,551],[1220,551]],
    clue: 'Stomp RAMP or CART to change Trial B, then LAUNCH both carts.',
    stages: [{task:'Test a STEEPER ramp — make Trial B a fair test!', pads:['RAMP','CART','LAUNCH!'], answer:2, hint:'Change only ramp steepness. Keep the cart the same.'}],
    complete: 'Fair test! Only ramp steepness changed.',
  },
};

export function isStomp(jumped: boolean, velocityY: number, feet: number, padTop: number) {
  return jumped && velocityY > 90 && feet >= padTop && feet <= padTop + 20;
}

// Shared geometry makes route constraints explicit and regression-testable.
export const ARCHIVE_DIVIDER = { x:1365, y:430, width:40, height:290 } as const;
export const ARCHIVE_GATE = { x:1520, y:0, width:16, height:720 } as const;
export const ARCHIVE_LEDGE_LAYOUT = [
  [273,512,136],[427,446,124],[555,474,134],
  [726,377,128],[905,340,132],[1088,364,136],[1270,376,132],
  [732,535,142],[918,523,136],[1100,540,134],[1280,542,126],[1437,445,142],
] as const;
export const ROOM_SCAN_MS=6000;
export { PASTA_FEEDBACK } from './pastaStack';

export function archiveRouteContact(x:number,feet:number,upperRoute:boolean) {
  if(x>660&&x<1190&&feet>500)return { upperRoute:false, action:'none' as const };
  if(x>660&&x<1156&&feet<400)return { upperRoute:true, action:'none' as const };
  if(x>1215&&x<1340&&Math.abs(feet-542)<=5)return { upperRoute:false, action:'return' as const };
  if(upperRoute&&x>1215&&x<1340&&Math.abs(feet-376)<=4)return { upperRoute:true, action:'solve' as const };
  return { upperRoute, action:'none' as const };
}

export const RELAY_PERIOD_MS = 2400;
export type TransitPhase = 'solid' | 'warning' | 'ghost';
export const RELAY_ROW_X = [680,1000,1320] as const;
export const RELAY_UPPER_TOP = 382;
export const RELAY_LOWER_TOP = 492;
export const RELAY_PLATFORM_WIDTH = 136;
export const RELAY_LOCK = { x:1460, top:382, width:110 } as const;
export const RELAY_SPRINGS = [470,980] as const;
export const RELAY_GATE_X = 1520;
const mod = (n:number,m:number) => ((n % m) + m) % m;
export function transitPlatformPhase(elapsedMs:number,periodic:boolean,index:number):TransitPhase {
  if(periodic){
    const phase=mod(elapsedMs-index*180,RELAY_PERIOD_MS);
    return phase<1500?'solid':phase<1900?'warning':'ghost';
  }
  // Deterministic irregular noise: vary each window's length and start offset.
  const shifted=Math.max(0,elapsedMs)+index*237;
  const window=Math.floor(shifted/1800);
  let seed=Math.imul(window+1,0x45d9f3b)^Math.imul(index+1,0x27d4eb2d);
  seed=Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0;
  const phase=shifted%1800;
  const solid=420+(seed%8)*110;
  const warning=180+((seed>>>8)%4)*60;
  return phase<solid?'solid':phase<solid+warning?'warning':'ghost';
}
export function relayPhaseForMotion(elapsed:number,periodic:boolean,index:number,reduced:boolean):TransitPhase {
  return reduced?(periodic?'solid':'ghost'):transitPlatformPhase(elapsed,periodic,index);
}
export function relayLockReady(contacts:ReadonlySet<number>,grounded:boolean,x:number,feet:number) {
  return contacts.size>=2&&grounded&&Math.abs(x-RELAY_LOCK.x)<=RELAY_LOCK.width/2&&Math.abs(feet-RELAY_LOCK.top)<=5;
}
export const VORTEX_BALCONY_TOP = 248;
export const VORTEX_BALCONY_LEFT = 1560;
export type VortexColumn = { x:number; topY:number; lift:number };
export function vortexColumns(fastSpin:boolean):ReadonlyArray<VortexColumn> {
  return fastSpin?[{x:720,topY:430,lift:320},{x:960,topY:360,lift:320},{x:1200,topY:290,lift:340},{x:1440,topY:215,lift:350}]:[{x:760,topY:435,lift:250},{x:1180,topY:435,lift:250}];
}
export function vortexCanSolve(fastSpin:boolean,grounded:boolean,x:number,feet:number) {
  return fastSpin&&grounded&&x>=1580&&Math.abs(feet-VORTEX_BALCONY_TOP)<=6;
}

export const MOLECULE_COLS = [580,780,980,1180,1380] as const;
export const MOLECULE_ROWS = [368,486] as const;
export const CONJUGATED_CHAIN = [0,1,0,0,1] as const;
export const MOLECULE_WIDTH = 128;
export const MOLECULE_DRAIN = {x:1485,top:430,width:64} as const;
export const MOLECULE_WOBBLE_MS = 320;
export const MOLECULE_GHOST_MS = 1100;
export function isConjugatedRing(col:number,row:0|1):boolean {
  return CONJUGATED_CHAIN[col]===row;
}
export function moleculeCanSolve(lit:ReadonlySet<number>,grounded:boolean,col:number,row:0|1):boolean {
  return grounded&&lit.size>=3&&col===4&&lit.has(4)&&isConjugatedRing(col,row);
}
export function moleculeDrainReady(lit:ReadonlySet<number>,grounded:boolean,fromChain:boolean):boolean {
  return grounded&&fromChain&&lit.size>=3;
}
export type MoleculePhase = 'neutral'|'lit'|'wobble'|'broken';
export function moleculeDefectPhase(elapsed:number):MoleculePhase {
  return elapsed<0?'neutral':elapsed<MOLECULE_WOBBLE_MS?'wobble':elapsed<MOLECULE_WOBBLE_MS+MOLECULE_GHOST_MS?'broken':'neutral';
}
export type SolarOutcome = 'mismatch'|'trapped'|'docked';
export type SolarField = -1|1;
export function solarChargeStep(fieldDir:SolarField,trapCleared:boolean):{holeTarget:'left'|'right';electronTarget:'left'|'right';matched:boolean;state:SolarOutcome} {
  if(fieldDir===1)return {holeTarget:'right',electronTarget:'left',matched:false,state:'mismatch'};
  return {holeTarget:'left',electronTarget:'right',matched:trapCleared,state:trapCleared?'docked':'trapped'};
}
export type SolarPhase = 'idle'|'moving'|SolarOutcome;
export function solarCanRelease(phase:SolarPhase):boolean {return phase==='trapped';}

export const GRAPH_SEGMENT_MS=2000;
export const GRAPH_DURATION_MS=6000;
export const GRAPH_START_X=500;
export const GRAPH_START_TOP=551;
export const GRAPH_TARGET=[{t:0,x:500},{t:2000,x:920},{t:4000,x:920},{t:6000,x:1340}] as const;
export type GraphPoint={t:number;x:number};
export function evaluateGraphSegments(seg1Dx:number,seg2Span:number,seg3Dx:number):{passed:[boolean,boolean,boolean];solved:boolean;hint:string} {
  const passed:[boolean,boolean,boolean]=[seg1Dx>=180,seg2Span<=110,seg3Dx>=180];
  const solved=passed.every(Boolean);
  return {passed,solved,hint:solved?'Trace matched!':!passed[1]?'Stay still during the flat middle line!':'Walk right on the rising slopes!'};
}
// Interpolate at exact phase boundaries; include all intermediate samples in the hold span.
export function graphSegmentStats(points:readonly GraphPoint[]):[number,number,number] {
  if(!points.length)return [0,0,0];
  const at=(t:number)=>{
    if(t<=points[0].t)return points[0].x;
    for(let i=1;i<points.length;i++)if(points[i].t>=t){const a=points[i-1],b=points[i];return a.x+(b.x-a.x)*(t-a.t)/Math.max(1,b.t-a.t);}
    return points[points.length-1].x;
  };
  const x0=at(0),x2=at(2000),x4=at(4000),x6=at(6000);
  const middle=[x2,x4,...points.filter(p=>p.t>2000&&p.t<4000).map(p=>p.x)];
  return [x2-x0,Math.max(...middle)-Math.min(...middle),x6-x4];
}
export type FairRamp='gentle'|'steep';
export type FairCart='light'|'heavy';
export function evaluateFairTest(ramp:FairRamp,cart:FairCart):{solved:boolean;changedCount:number;message:string} {
  const changedCount=Number(ramp==='steep')+Number(cart==='heavy');
  if(changedCount===0)return {solved:false,changedCount,message:'Both setups are identical! Change ONLY the ramp.'};
  if(changedCount===2)return {solved:false,changedCount,message:'Two things changed (ramp + cart)! Change only ONE variable.'};
  if(cart==='heavy')return {solved:false,changedCount,message:'That tests cart weight — we want to test a STEEPER ramp!'};
  return {solved:true,changedCount,message:'Fair test! Only ramp steepness changed.'};
}
// Ideal model: mass does not change acceleration on the same ramp.
export function fairCartProgress(ramp:FairRamp,elapsed:number):number {
  const t=Math.max(0,Math.min(1,elapsed/(ramp==='steep'?620:900)));
  return t*t;
}

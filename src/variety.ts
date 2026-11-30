import { secretRoomSites } from './secretRoomSites';
import { scienceChallenges } from './scienceChallenges';
import { GROUND_SEGMENTS } from './gameData';
import { levelRoutes, type GroundRange } from './levelRoutes';
import {EXPERIMENTS} from './researchData';

export const AVATARS=[{key:'cub',name:'Lion Cub'},{key:'lion',name:'Lion Scientist'},{key:'einstein',name:'Einstein'},{key:'curie',name:'Marie Curie'}] as const;
export type PowerKind='gravity'|'shield'|'speed'|'energy'|'exciton'|'mobility'|'spring'|'evidence'|'motion';
export const POWERUPS:Record<PowerKind,{name:string;effect:string;hud:string;texture:string;duration:number}>= {
  gravity:{name:'Gravity Backpack',effect:'Jump higher for 8s',hud:'LOW-G',texture:'boost',duration:8000},shield:{name:'Magnetic Shield',effect:'Blocks one hit for 10s',hud:'MAGNETIC SHIELD',texture:'shield',duration:10000},speed:{name:'Orbital Assist',effect:'Run faster for 9s',hud:'ORBITAL ASSIST',texture:'speed',duration:9000},
  energy:{name:'Energy Boost',effect:'Jump higher over energy barriers for 8s',hud:'ENERGY BOOST',texture:'energy',duration:8000},exciton:{name:'Exciton Shield',effect:'Blocks one hit for 10s',hud:'EXCITON SHIELD',texture:'exciton',duration:10000},mobility:{name:'Mobility Enhancer',effect:'Run faster through disorder for 9s',hud:'HIGH MOBILITY',texture:'mobility',duration:9000},
  spring:{name:'Spring Launcher',effect:'Jump higher for 8s',hud:'SPRING',texture:'spring',duration:8000},evidence:{name:'Evidence Bonus',effect:'Double the next eligible reward within 10s',hud:'2× EVIDENCE',texture:'evidence',duration:10000},motion:{name:'Motion Booster',effect:'Run faster for 9s',hud:'MOTION BOOST',texture:'motion',duration:9000}
};
export function powerKind(level:string,kind:string):PowerKind{if(level.startsWith('CM'))return ({gravity:'energy',shield:'exciton',speed:'mobility'} as Record<string,PowerKind>)[kind]??kind as PowerKind;if(level.startsWith('PER'))return ({gravity:'spring',shield:'evidence',speed:'motion'} as Record<string,PowerKind>)[kind]??kind as PowerKind;return kind as PowerKind}
export function powerDetails(level: string, kind: PowerKind) {
  if(level==='PER-2'&&kind==='evidence')return {...POWERUPS.evidence,effect:'Double the next correct lab explanation',hud:'2× NEXT LAB'};
  if(level==='CM-2'&&kind==='mobility')return {
    ...POWERUPS.mobility,name:'Trap Release',effect:'Prevents trap slowdown for 9s',hud:'TRAP RELEASE',
  };
  return POWERUPS[kind];
}

export function seededRandom(seed:number){let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}}
export function layoutSeed(level:string,run:number){let n=2166136261;for(const c of level)n=Math.imul(n^c.charCodeAt(0),16777619);return (n+Math.imul(run,2654435761))>>>0}
export function protectedXs(level:string){const station=scienceChallenges[level];const room=secretRoomSites[level];return [...(levelRoutes[level]?.checkpoints.map(checkpoint=>checkpoint[0])??[]),...(level==='PER-2'?EXPERIMENTS.map(e=>e.x):[]),...(station?[station.x]:[]),...(room?[room.entrance,room.landing]:[]),160,9020]}
export function safeGroundX(x:number,random:()=>number,protectedPoints:number[],occupied:number[]=[],radius=160,ground:readonly GroundRange[]=GROUND_SEGMENTS){const candidates:number[]=[];for(const [start,end] of ground){for(let px=start+110;px<=end-110;px+=20){if(Math.abs(px-x)<=radius&&protectedPoints.every(p=>Math.abs(px-p)>=125)&&occupied.every(p=>Math.abs(px-p)>=125))candidates.push(px)}}if(candidates.length)return candidates[Math.floor(random()*candidates.length)];const all:number[]=[];for(const [start,end] of ground)for(let px=start+110;px<=end-110;px+=20)if(protectedPoints.every(p=>Math.abs(px-p)>=125)&&occupied.every(p=>Math.abs(px-p)>=125))all.push(px);all.sort((a,b)=>Math.abs(a-x)-Math.abs(b-x));return all[0]??x}
// Keep gap bridges and high stepping chains unchanged. Low ledges can shift only inside their existing ground segment.
export function variedPlatformX(x:number,y:number,move:number,random:()=>number,protectedPoints:number[],occupied:number[],ground:readonly GroundRange[]=GROUND_SEGMENTS){if(y<385)return x;const seg=ground.find(([a,b])=>x-move>=a+65&&x+move<=b-65);if(!seg)return x;const candidates=[-65,-45,-25,25,45,65].map(dx=>x+dx).filter(px=>px-move>=seg[0]+65&&px+move<=seg[1]-65&&protectedPoints.every(p=>Math.abs(px-p)>move+90)&&occupied.every(p=>Math.abs(px-p)>120));return candidates.length?candidates[Math.floor(random()*candidates.length)]:x}

export function spacedGroundX(target: number, reserved: readonly number[], clearance: number, random?: () => number, ground: readonly GroundRange[] = GROUND_SEGMENTS) {
  const safe: number[] = [];
  for (const [start, end] of ground) {
    for (let x = start + 110; x <= end - 110; x += 10) {
      if (reserved.every(other => Math.abs(x - other) >= clearance)) safe.push(x);
    }
  }
  safe.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
  const nearest = safe[0];
  if (nearest === undefined) return safeGroundX(target, () => 0, [], [...reserved], 160, ground);
  if (!random) return nearest;
  const nearby = safe.filter(x => Math.abs(x - target) <= Math.abs(nearest - target) + 40);
  return nearby[Math.floor(random() * nearby.length)];
}

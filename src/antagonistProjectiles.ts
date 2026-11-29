import { seededRandom } from './variety';
import { transitShotAngles, transitVolleyPhase, TRANSIT_SHOT_RANGE, TRANSIT_SHOT_SPEED } from './transitVolley';
import { emitterTiming, type RayKind } from './radiation';
export type ShotPattern = 'fan'|'single'|'triple';
export function antagonistPattern(level:string,index:number,kind?:RayKind):ShotPattern {
  if(level==='EXO-2')return 'fan';
  if(kind==='gamma'||kind==='beta'||(level==='EXO-1'&&index%2===1))return 'fan';
  return kind==='xray'?'triple':'single';
}
export function antagonistAngles(seed:number,cycle:number,pattern:ShotPattern):number[] {
  if(pattern==='fan')return transitShotAngles(seed,cycle);
  const random=seededRandom((seed+Math.imul(cycle,0x9e3779b1))>>>0);
  const choice=random();
  // Include near-horizontal shots so ground-level runners are threatened too.
  const degrees=choice<.25?random()*9:choice<.5?171+random()*9:15+random()*150;
  const center=degrees*Math.PI/180;
  if(pattern==='single')return [center];
  return [-Math.PI/6,0,Math.PI/6].map(offset=>Math.max(0,Math.min(Math.PI,center+offset)));
}
export function antagonistPhase(elapsed:number,offset:number,kind?:RayKind){
  if(!kind)return transitVolleyPhase(elapsed,offset);
  const t=emitterTiming(kind),period=t.rest+t.warning+t.active+t.recovery;
  const age=elapsed+offset,cycle=Math.floor(age/period),flightTime=age%period-t.rest-t.warning;
  return {cycle,flightTime,warning:flightTime>=-t.warning&&flightTime<0,firing:flightTime>=0&&flightTime<TRANSIT_SHOT_RANGE/TRANSIT_SHOT_SPEED*1000};
}
// A shot is evaluated from its fixed launch coordinates, never from the enemy's
// current bobbing/patrol position. Collision sweeps the previous-to-current step.
export interface ShotOrigin { x:number;y:number }
export function shotDistance(flightTime:number):number {return Math.min(TRANSIT_SHOT_RANGE,Math.max(0,flightTime)*TRANSIT_SHOT_SPEED/1000)}

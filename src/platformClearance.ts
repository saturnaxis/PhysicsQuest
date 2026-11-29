import type { GroundRange } from './levelRoutes';

// Conservative visual bounds, not just the smaller Arcade collision box.
// The 54px player body gets 6px of clearance above its head.
export const PLAYER_CLEARANCE = 60;
export const GROUND_TOP = 578;
export interface LedgeEnvelope { x:number; y:number; width:number; height:number; sweep:number; lockX?:boolean }
const horizontalOverlap=(a:LedgeEnvelope,b:LedgeEnvelope)=>Math.abs(a.x-b.x)<(a.width+b.width)/2+a.sweep+b.sweep+4;
export function ledgesConflict(a:LedgeEnvelope,b:LedgeEnvelope):boolean {
  return horizontalOverlap(a,b) && Math.abs(a.y-b.y)<(a.height+b.height)/2+PLAYER_CLEARANCE;
}
export function groundClearance(ledge:LedgeEnvelope,ground:readonly GroundRange[]):number {
  const half=ledge.width/2+ledge.sweep+2;
  return ground.some(([left,right])=>ledge.x+half>left&&ledge.x-half<right) ? GROUND_TOP-ledge.y-ledge.height/2 : Infinity;
}
// Preserve the authored route where possible. Use a small horizontal adjustment
// when it avoids an excessive height change; never shift protected ledges.
// Reserve scanner-route steps before resolving the main route.
export function clearLedgeLayout(ledges:readonly LedgeEnvelope[],ground:readonly GroundRange[],reserved:readonly LedgeEnvelope[]=[]):LedgeEnvelope[] {
  const result=ledges.map(l=>({...l}));
  const placed=reserved.map(l=>({...l}));
  const order=result.map((_,i)=>i).sort((a,b)=>result[b].y-result[a].y);
  for(const i of order){
    const original=result[i];let best:LedgeEnvelope|undefined,bestCost=Infinity;
    const offsets=original.lockX?[0]:[0,...Array.from({length:12},(_,j)=>[4*(j+1),-4*(j+1)]).flat()];
    for(const dx of offsets){
      const l={...original,x:original.x+dx};
      const limit=groundClearance(l,ground)===Infinity?550:Math.floor(GROUND_TOP-PLAYER_CLEARANCE-l.height/2);
      const candidates=[Math.min(original.y,limit),...placed.filter(p=>horizontalOverlap(l,p)).flatMap(p=>[
        Math.floor(p.y-(p.height+l.height)/2-PLAYER_CLEARANCE),
        Math.ceil(p.y+(p.height+l.height)/2+PLAYER_CLEARANCE),
      ])];
      for(const y of candidates){
        if(y>limit||y>original.y+28)continue;
        const candidate={...l,y};
        if(placed.some(p=>ledgesConflict(candidate,p)))continue;
        const cost=Math.abs(y-original.y)+1.5*Math.abs(dx)+(y>original.y?4:0);
        if(cost<bestCost){bestCost=cost;best=candidate;}
      }
    }
    // A ledge can always be placed above all earlier ledges if no nearby
    // solution exists. This fallback maintains collision clearance.
    if(!best){best={...original};if(groundClearance(best,ground)<PLAYER_CLEARANCE)best.y=Math.floor(GROUND_TOP-PLAYER_CLEARANCE-best.height/2);for(let pass=0;pass<=placed.length;pass++){const conflicts=placed.filter(p=>ledgesConflict(best!,p));if(!conflicts.length)break;best.y=Math.floor(Math.min(...conflicts.map(p=>p.y-(p.height+best!.height)/2-PLAYER_CLEARANCE)));}}
    result[i]=best;placed.push(best);
  }
  return result;
}

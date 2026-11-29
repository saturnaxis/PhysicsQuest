import { makeResearchLedges, researchRouteLedges } from './researchData';
import { PASTA_SCANNER_ROUTE } from './bonusPlatform';
import type { LedgeEnvelope } from './platformClearance';

export const EXO1_LEDGES: [number,number,number][] = [[430,525,0],[650,485,0],[860,445,120],[1080,500,0],[1420,430,0],[1740,350,160],[1980,500,0],[2350,420,110],[2750,510,0],[3150,410,160],[3570,320,0],[3820,500,0],[4300,430,65],[4580,330,0],[4990,480,120],[5450,390,0],[5850,500,130],[6270,405,0],[6660,330,150],[7120,480,0],[7520,390,0],[7910,300,180],[8260,470,0]];
export const TRANSIT_UPPER: [number,number][] = [[420,500],[620,430],[820,360],[1020,300],[1260,300],[1500,300],[3300,300],[3600,300],[3900,300],[6000,300],[6300,300],[6600,300],[8650,300],[8900,300]];
export const TRANSIT_LOWER: [number,number][] = [[1800,500],[2050,510],[2300,510],[2550,510],[2750,500],[4400,500],[4650,510],[4900,510],[5150,510],[5400,500],[7100,500],[7350,510],[7600,510],[7850,510],[8100,500]];
export const NS1_LEDGES: [number,number,number][] = [[420,500,0],[760,440,0],[1120,375,90],[1650,455,0],[1900,350,120],[2280,500,0],[2680,405,100],[3100,330,0],[3500,470,130],[3950,380,0],[4380,500,0],[4800,420,120],[5250,340,0],[5870,465,90],[6150,370,0],[6600,500,130],[7050,420,0],[7500,330,100],[7990,460,0],[8400,370,130],[8750,500,0]];
export const NS2_LEDGES: [number,number,number][] = [[420,500,0],[760,420,110],[1120,340,0],[1720,470,0],[1900,380,130],[2280,500,0],[2680,390,120],[3100,310,0],[3260,465,80],[3950,360,0],[4380,500,0],[4800,400,130],[5250,320,0],[5700,465,100],[6150,350,0],[6600,500,140],[7050,400,0],[7500,310,120],[7990,460,0],[8400,350,140],[8750,500,0]];
export const PASTA_FEATURES: [number,number,number,string][] = [[7150,370,76,'GNOCCHI'],[7670,390,130,'SPAGHETTI'],[8100,360,170,'LASAGNA']];
export const TRANSIT_CLIMBS=[2850,5550,8250] as const;
export const transitClimbLedges=(x:number):[number,number,number][]=>[500,440,380,320].map((y,i)=>[x+i*105,y,0]);
// These are the same authored ledges used by the scene builders. The test
// suite exercises them before Phaser creates their bodies.
export function mainLedgeLayout(level:string):LedgeEnvelope[]{
  const variant=['CM-1','CM-2','PER-1','PER-2'].indexOf(level);
  const raw=level==='EXO-1'?EXO1_LEDGES:level==='EXO-2'?[...TRANSIT_UPPER,...TRANSIT_LOWER,...TRANSIT_CLIMBS.flatMap(transitClimbLedges)]:level==='NS-1'?NS1_LEDGES:level==='NS-2'?NS2_LEDGES:variant>=0?[...makeResearchLedges(variant),...(researchRouteLedges[level]??[])]:[];
  const ledges=raw.map(([x,y,sweep=0])=>({x,y,sweep,width:96,height:38}));
  if(level==='NS-1')ledges.push(...PASTA_FEATURES.map(([x,y,width])=>({x,y,width,height:32,sweep:0})));
  return ledges;
}
export const reservedScannerLedges=(level:string):LedgeEnvelope[]=>level==='NS-1'?PASTA_SCANNER_ROUTE.map(p=>({x:p.x,y:p.y,width:96,height:38,sweep:0})):[];
